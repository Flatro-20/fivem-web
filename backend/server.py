from fastapi import FastAPI, APIRouter, HTTPException, Depends, UploadFile, File, Form
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional
import uuid
from datetime import datetime, timezone, timedelta
import bcrypt
import jwt
import base64

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# JWT Configuration
SECRET_KEY = os.environ.get('JWT_SECRET', 'your-secret-key-change-in-production')
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 60 * 24 * 7  # 7 days

# Create the main app
app = FastAPI()
api_router = APIRouter(prefix="/api")
security = HTTPBearer()

# Models
class User(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    username: str
    email: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class UserRegister(BaseModel):
    username: str
    email: str
    password: str

class UserLogin(BaseModel):
    username: str
    password: str

class Script(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    title: str
    description: str
    category: str
    features: List[str]
    installation_steps: str
    image_url: Optional[str] = None
    image_data: Optional[str] = None  # Base64 encoded image
    youtube_url: Optional[str] = None
    external_link: Optional[str] = None
    zip_file_data: Optional[str] = None  # Base64 encoded ZIP
    zip_file_name: Optional[str] = None
    author_id: str
    author_username: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    downloads: int = 0

class ScriptCreate(BaseModel):
    title: str
    description: str
    category: str
    features: List[str]
    installation_steps: str
    youtube_url: Optional[str] = None
    external_link: Optional[str] = None

# Helper functions
def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

def verify_password(password: str, hashed: str) -> bool:
    return bcrypt.checkpw(password.encode('utf-8'), hashed.encode('utf-8'))

def create_access_token(data: dict):
    to_encode = data.copy()
    expire = datetime.now(timezone.utc) + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    try:
        token = credentials.credentials
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        user_id: str = payload.get("sub")
        if user_id is None:
            raise HTTPException(status_code=401, detail="Invalid authentication credentials")
        
        user = await db.users.find_one({"id": user_id}, {"_id": 0})
        if user is None:
            raise HTTPException(status_code=401, detail="User not found")
        return User(**user)
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.JWTError:
        raise HTTPException(status_code=401, detail="Invalid token")

# Auth Routes
@api_router.post("/auth/register")
async def register(user_data: UserRegister):
    # Check if username exists
    existing_user = await db.users.find_one({"username": user_data.username})
    if existing_user:
        raise HTTPException(status_code=400, detail="Username already exists")
    
    # Check if email exists
    existing_email = await db.users.find_one({"email": user_data.email})
    if existing_email:
        raise HTTPException(status_code=400, detail="Email already exists")
    
    # Create user
    user = User(
        username=user_data.username,
        email=user_data.email
    )
    
    user_dict = user.model_dump()
    user_dict['password'] = hash_password(user_data.password)
    user_dict['created_at'] = user_dict['created_at'].isoformat()
    
    await db.users.insert_one(user_dict)
    
    # Create token
    access_token = create_access_token(data={"sub": user.id})
    
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user": user.model_dump()
    }

@api_router.post("/auth/login")
async def login(credentials: UserLogin):
    user = await db.users.find_one({"username": credentials.username})
    if not user:
        raise HTTPException(status_code=401, detail="Invalid username or password")
    
    if not verify_password(credentials.password, user['password']):
        raise HTTPException(status_code=401, detail="Invalid username or password")
    
    access_token = create_access_token(data={"sub": user['id']})
    
    user_obj = User(**user)
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user": user_obj.model_dump()
    }

@api_router.get("/auth/me", response_model=User)
async def get_me(current_user: User = Depends(get_current_user)):
    return current_user

# Script Routes
@api_router.post("/scripts")
async def create_script(
    title: str = Form(...),
    description: str = Form(...),
    category: str = Form(...),
    features: str = Form(...),  # JSON string of array
    installation_steps: str = Form(...),
    youtube_url: Optional[str] = Form(None),
    external_link: Optional[str] = Form(None),
    image: Optional[UploadFile] = File(None),
    zip_file: Optional[UploadFile] = File(None),
    current_user: User = Depends(get_current_user)
):
    import json
    
    # Parse features
    features_list = json.loads(features) if features else []
    
    script = Script(
        title=title,
        description=description,
        category=category,
        features=features_list,
        installation_steps=installation_steps,
        youtube_url=youtube_url,
        external_link=external_link,
        author_id=current_user.id,
        author_username=current_user.username
    )
    
    script_dict = script.model_dump()
    
    # Handle image upload
    if image:
        image_bytes = await image.read()
        script_dict['image_data'] = base64.b64encode(image_bytes).decode('utf-8')
        script_dict['image_url'] = f"data:image/{image.filename.split('.')[-1]};base64,{script_dict['image_data']}"
    
    # Handle ZIP upload
    if zip_file:
        zip_bytes = await zip_file.read()
        script_dict['zip_file_data'] = base64.b64encode(zip_bytes).decode('utf-8')
        script_dict['zip_file_name'] = zip_file.filename
    
    script_dict['created_at'] = script_dict['created_at'].isoformat()
    
    await db.scripts.insert_one(script_dict)
    
    return script

@api_router.get("/scripts", response_model=List[Script])
async def get_scripts(category: Optional[str] = None, search: Optional[str] = None):
    query = {}
    if category:
        query['category'] = category
    if search:
        query['$or'] = [
            {'title': {'$regex': search, '$options': 'i'}},
            {'description': {'$regex': search, '$options': 'i'}}
        ]
    
    scripts = await db.scripts.find(query, {"_id": 0}).sort("created_at", -1).to_list(1000)
    
    for script in scripts:
        if isinstance(script.get('created_at'), str):
            script['created_at'] = datetime.fromisoformat(script['created_at'])
    
    return scripts

@api_router.get("/scripts/{script_id}", response_model=Script)
async def get_script(script_id: str):
    script = await db.scripts.find_one({"id": script_id}, {"_id": 0})
    if not script:
        raise HTTPException(status_code=404, detail="Script not found")
    
    if isinstance(script.get('created_at'), str):
        script['created_at'] = datetime.fromisoformat(script['created_at'])
    
    return Script(**script)

@api_router.post("/scripts/{script_id}/download")
async def download_script(script_id: str, current_user: User = Depends(get_current_user)):
    script = await db.scripts.find_one({"id": script_id})
    if not script:
        raise HTTPException(status_code=404, detail="Script not found")
    
    # Increment download count
    await db.scripts.update_one(
        {"id": script_id},
        {"$inc": {"downloads": 1}}
    )
    
    return {
        "zip_file_data": script.get('zip_file_data'),
        "zip_file_name": script.get('zip_file_name'),
        "external_link": script.get('external_link')
    }

@api_router.get("/categories")
async def get_categories():
    return [
        "Vehicle",
        "Weapon",
        "Map",
        "Job",
        "UI",
        "Misc"
    ]

@api_router.get("/")
async def root():
    return {"message": "openDEV API"}

# Include router
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()