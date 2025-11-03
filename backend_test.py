import requests
import sys
import json
import base64
from datetime import datetime

class FiveMPlatformTester:
    def __init__(self, base_url="https://fivem-resource-hub-1.preview.emergentagent.com"):
        self.base_url = base_url
        self.token = None
        self.tests_run = 0
        self.tests_passed = 0
        self.user_id = None

    def run_test(self, name, method, endpoint, expected_status, data=None, files=None, headers=None):
        """Run a single API test"""
        url = f"{self.base_url}/api/{endpoint}"
        test_headers = {'Content-Type': 'application/json'}
        
        if self.token:
            test_headers['Authorization'] = f'Bearer {self.token}'
        
        if headers:
            test_headers.update(headers)
        
        # Remove Content-Type for file uploads
        if files:
            test_headers.pop('Content-Type', None)

        self.tests_run += 1
        print(f"\n🔍 Testing {name}...")
        print(f"   URL: {url}")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=test_headers)
            elif method == 'POST':
                if files:
                    response = requests.post(url, data=data, files=files, headers=test_headers)
                else:
                    response = requests.post(url, json=data, headers=test_headers)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=test_headers)
            elif method == 'DELETE':
                response = requests.delete(url, headers=test_headers)

            success = response.status_code == expected_status
            if success:
                self.tests_passed += 1
                print(f"✅ Passed - Status: {response.status_code}")
                try:
                    return success, response.json()
                except:
                    return success, response.text
            else:
                print(f"❌ Failed - Expected {expected_status}, got {response.status_code}")
                print(f"   Response: {response.text}")
                return False, {}

        except Exception as e:
            print(f"❌ Failed - Error: {str(e)}")
            return False, {}

    def test_root_endpoint(self):
        """Test root API endpoint"""
        success, response = self.run_test(
            "Root API Endpoint",
            "GET",
            "",
            200
        )
        return success

    def test_categories(self):
        """Test categories endpoint"""
        success, response = self.run_test(
            "Get Categories",
            "GET",
            "categories",
            200
        )
        if success:
            print(f"   Categories: {response}")
        return success

    def test_register(self, username, email, password):
        """Test user registration"""
        success, response = self.run_test(
            "User Registration",
            "POST",
            "auth/register",
            200,
            data={"username": username, "email": email, "password": password}
        )
        if success and 'access_token' in response:
            self.token = response['access_token']
            self.user_id = response['user']['id']
            print(f"   User ID: {self.user_id}")
            return True
        return False

    def test_login(self, username, password):
        """Test user login"""
        success, response = self.run_test(
            "User Login",
            "POST",
            "auth/login",
            200,
            data={"username": username, "password": password}
        )
        if success and 'access_token' in response:
            self.token = response['access_token']
            self.user_id = response['user']['id']
            print(f"   User ID: {self.user_id}")
            return True
        return False

    def test_get_me(self):
        """Test get current user"""
        success, response = self.run_test(
            "Get Current User",
            "GET",
            "auth/me",
            200
        )
        return success

    def test_get_scripts_empty(self):
        """Test getting scripts when empty"""
        success, response = self.run_test(
            "Get Scripts (Empty)",
            "GET",
            "scripts",
            200
        )
        if success:
            print(f"   Scripts count: {len(response)}")
        return success

    def test_create_script_with_file(self):
        """Test creating script with file upload"""
        # Create a simple test image (1x1 pixel PNG)
        test_image_data = base64.b64decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==')
        
        # Create a simple test ZIP file content
        test_zip_data = b'PK\x03\x04\x14\x00\x00\x00\x08\x00\x00\x00!\x00\x00\x00\x00\x00\x00\x00\x00\x00\x00\x00\x00\x00\x08\x00\x00\x00test.txtPK\x01\x02\x14\x00\x14\x00\x00\x00\x08\x00\x00\x00!\x00\x00\x00\x00\x00\x00\x00\x00\x00\x00\x00\x00\x00\x08\x00\x00\x00\x00\x00\x00\x00\x00\x00\x00\x00\x80\x01\x00\x00\x00\x00test.txtPK\x05\x06\x00\x00\x00\x00\x01\x00\x01\x006\x00\x00\x00&\x00\x00\x00\x00\x00'
        
        form_data = {
            'title': 'Test Vehicle Script',
            'description': 'A test script for vehicles',
            'category': 'Vehicle',
            'features': '["Fast cars", "Custom handling", "Multiple models"]',
            'installation_steps': '1. Download script\n2. Extract to resources\n3. Add to server.cfg',
            'youtube_url': 'https://www.youtube.com/watch?v=dQw4w9WgXcQ'
        }
        
        files = {
            'image': ('test.png', test_image_data, 'image/png'),
            'zip_file': ('test_script.zip', test_zip_data, 'application/zip')
        }
        
        success, response = self.run_test(
            "Create Script with Files",
            "POST",
            "scripts",
            200,
            data=form_data,
            files=files
        )
        
        if success:
            self.script_id = response.get('id')
            print(f"   Script ID: {self.script_id}")
            return True
        return False

    def test_create_script_with_link(self):
        """Test creating script with external link"""
        form_data = {
            'title': 'Test Map Script',
            'description': 'A test map script with external link',
            'category': 'Map',
            'features': '["Custom map", "High quality", "Optimized"]',
            'installation_steps': '1. Download from link\n2. Extract to resources\n3. Restart server',
            'external_link': 'https://github.com/example/script.zip'
        }
        
        success, response = self.run_test(
            "Create Script with External Link",
            "POST",
            "scripts",
            200,
            data=form_data,
            files={}  # Empty files dict to trigger form data
        )
        
        if success:
            self.script_id_2 = response.get('id')
            print(f"   Script ID: {self.script_id_2}")
            return True
        return False

    def test_get_scripts_with_data(self):
        """Test getting scripts after creating some"""
        success, response = self.run_test(
            "Get Scripts (With Data)",
            "GET",
            "scripts",
            200
        )
        if success:
            print(f"   Scripts count: {len(response)}")
            for script in response:
                print(f"   - {script['title']} by {script['author_username']}")
        return success

    def test_get_script_by_id(self):
        """Test getting specific script by ID"""
        if not hasattr(self, 'script_id'):
            print("   Skipping - No script ID available")
            return True
            
        success, response = self.run_test(
            "Get Script by ID",
            "GET",
            f"scripts/{self.script_id}",
            200
        )
        return success

    def test_search_scripts(self):
        """Test script search functionality"""
        success, response = self.run_test(
            "Search Scripts",
            "GET",
            "scripts?search=vehicle",
            200
        )
        if success:
            print(f"   Search results: {len(response)}")
        return success

    def test_filter_scripts_by_category(self):
        """Test script filtering by category"""
        success, response = self.run_test(
            "Filter Scripts by Category",
            "GET",
            "scripts?category=Vehicle",
            200
        )
        if success:
            print(f"   Vehicle scripts: {len(response)}")
        return success

    def test_download_script(self):
        """Test script download"""
        if not hasattr(self, 'script_id'):
            print("   Skipping - No script ID available")
            return True
            
        success, response = self.run_test(
            "Download Script",
            "POST",
            f"scripts/{self.script_id}/download",
            200
        )
        if success:
            has_zip = 'zip_file_data' in response and response['zip_file_data']
            has_link = 'external_link' in response and response['external_link']
            print(f"   Has ZIP data: {has_zip}")
            print(f"   Has external link: {has_link}")
        return success

    def test_unauthorized_access(self):
        """Test unauthorized access to protected endpoints"""
        # Temporarily remove token
        original_token = self.token
        self.token = None
        
        success, response = self.run_test(
            "Unauthorized Script Creation",
            "POST",
            "scripts",
            401,
            data={'title': 'Test', 'description': 'Test', 'category': 'Vehicle', 'features': '[]', 'installation_steps': 'Test'}
        )
        
        # Restore token
        self.token = original_token
        return success

def main():
    # Setup
    tester = FiveMPlatformTester()
    test_user = f"testuser_{datetime.now().strftime('%H%M%S')}"
    test_email = f"test_{datetime.now().strftime('%H%M%S')}@example.com"
    test_password = "TestPass123!"

    print("🚀 Starting FiveM Platform API Tests")
    print(f"Base URL: {tester.base_url}")
    print(f"Test User: {test_user}")

    # Run tests in order
    tests = [
        ("Root Endpoint", tester.test_root_endpoint),
        ("Categories", tester.test_categories),
        ("User Registration", lambda: tester.test_register(test_user, test_email, test_password)),
        ("Get Current User", tester.test_get_me),
        ("Get Scripts (Empty)", tester.test_get_scripts_empty),
        ("Create Script with Files", tester.test_create_script_with_file),
        ("Create Script with Link", tester.test_create_script_with_link),
        ("Get Scripts (With Data)", tester.test_get_scripts_with_data),
        ("Get Script by ID", tester.test_get_script_by_id),
        ("Search Scripts", tester.test_search_scripts),
        ("Filter by Category", tester.test_filter_scripts_by_category),
        ("Download Script", tester.test_download_script),
        ("Unauthorized Access", tester.test_unauthorized_access),
        ("User Login", lambda: tester.test_login(test_user, test_password)),
    ]

    failed_tests = []
    
    for test_name, test_func in tests:
        try:
            if not test_func():
                failed_tests.append(test_name)
        except Exception as e:
            print(f"❌ {test_name} - Exception: {str(e)}")
            failed_tests.append(test_name)

    # Print results
    print(f"\n📊 Test Results:")
    print(f"Tests run: {tester.tests_run}")
    print(f"Tests passed: {tester.tests_passed}")
    print(f"Tests failed: {len(failed_tests)}")
    
    if failed_tests:
        print(f"\n❌ Failed tests:")
        for test in failed_tests:
            print(f"  - {test}")
    
    success_rate = (tester.tests_passed / tester.tests_run * 100) if tester.tests_run > 0 else 0
    print(f"\nSuccess rate: {success_rate:.1f}%")
    
    return 0 if len(failed_tests) == 0 else 1

if __name__ == "__main__":
    sys.exit(main())