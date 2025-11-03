import { useState, useEffect } from "react";
import axios from "axios";
import { API } from "../App";
import { useNavigate } from "react-router-dom";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ArrowLeft, Upload, X } from "lucide-react";
import { toast } from "sonner";

const UploadScript = ({ user }) => {
  const navigate = useNavigate();
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    category: "",
    features: "",
    installation_steps: "",
    youtube_url: "",
    external_link: ""
  });
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [zipFile, setZipFile] = useState(null);
  const [uploadMethod, setUploadMethod] = useState("file"); // "file" or "link"

  useEffect(() => {
    fetchCategories();
  }, []);

  const fetchCategories = async () => {
    try {
      const res = await axios.get(`${API}/categories`);
      setCategories(res.data);
    } catch (error) {
      console.error("Error fetching categories:", error);
    }
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setImageFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleZipChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setZipFile(file);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Validate category
    if (!formData.category) {
      toast.error("Please select a category");
      return;
    }
    
    setLoading(true);

    try {
      const formDataToSend = new FormData();
      formDataToSend.append('title', formData.title);
      formDataToSend.append('description', formData.description);
      formDataToSend.append('category', formData.category);
      
      // Parse features from text
      const featuresArray = formData.features.split('\n').filter(f => f.trim());
      formDataToSend.append('features', JSON.stringify(featuresArray));
      
      formDataToSend.append('installation_steps', formData.installation_steps);
      
      if (formData.youtube_url) {
        formDataToSend.append('youtube_url', formData.youtube_url);
      }
      
      if (uploadMethod === "link" && formData.external_link) {
        formDataToSend.append('external_link', formData.external_link);
      }
      
      if (imageFile) {
        formDataToSend.append('image', imageFile);
      }
      
      if (uploadMethod === "file" && zipFile) {
        formDataToSend.append('zip_file', zipFile);
      }

      await axios.post(`${API}/scripts`, formDataToSend, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });

      toast.success("Script uploaded successfully!");
      navigate('/');
    } catch (error) {
      toast.error(error.response?.data?.detail || "Failed to upload script");
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-black">
      {/* Header */}
      <header className="border-b border-zinc-800 bg-black/50 backdrop-blur-sm">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Button 
              onClick={() => navigate('/')} 
              variant="ghost" 
              className="text-zinc-400 hover:text-white"
              data-testid="back-button"
            >
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <h1 className="text-2xl font-bold text-white">Upload Script</h1>
          </div>
          <div className="flex items-center gap-3">
            <img 
              src="https://customer-assets.emergentagent.com/job_7d12804d-5532-4102-85b5-6f54532985cd/artifacts/hn8qli9z_logo.png" 
              alt="openDEV" 
              className="h-10 w-10"
            />
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-8 max-w-3xl">
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Title */}
          <div>
            <Label htmlFor="title" className="text-white text-lg">Titulli</Label>
            <Input
              id="title"
              placeholder="Script name"
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              className="bg-zinc-900 border-zinc-800 text-white mt-2"
              required
              data-testid="title-input"
            />
          </div>

          {/* Category */}
          <div>
            <Label htmlFor="category" className="text-white text-lg">Kategoria</Label>
            <Select value={formData.category} onValueChange={(val) => setFormData({ ...formData, category: val })}>
              <SelectTrigger className="bg-zinc-900 border-zinc-800 text-white mt-2" data-testid="category-select">
                <SelectValue placeholder="Select category" />
              </SelectTrigger>
              <SelectContent className="bg-zinc-900 border-zinc-800 text-white">
                {categories.map(cat => (
                  <SelectItem key={cat} value={cat} className="text-white">{cat}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Description */}
          <div>
            <Label htmlFor="description" className="text-white text-lg">Përshkrimi</Label>
            <Textarea
              id="description"
              placeholder="Describe your script..."
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              className="bg-zinc-900 border-zinc-800 text-white mt-2 min-h-[100px]"
              required
              data-testid="description-input"
            />
          </div>

          {/* Features */}
          <div>
            <Label htmlFor="features" className="text-white text-lg">Karakteristikat (një për rresht)</Label>
            <Textarea
              id="features"
              placeholder="Feature 1\nFeature 2\nFeature 3"
              value={formData.features}
              onChange={(e) => setFormData({ ...formData, features: e.target.value })}
              className="bg-zinc-900 border-zinc-800 text-white mt-2 min-h-[100px]"
              data-testid="features-input"
            />
          </div>

          {/* Installation Steps */}
          <div>
            <Label htmlFor="installation" className="text-white text-lg">Udhëzimet e Instalimit</Label>
            <Textarea
              id="installation"
              placeholder="1. Download script\n2. Extract files\n3. Place in resources folder"
              value={formData.installation_steps}
              onChange={(e) => setFormData({ ...formData, installation_steps: e.target.value })}
              className="bg-zinc-900 border-zinc-800 text-white mt-2 min-h-[120px]"
              required
              data-testid="installation-input"
            />
          </div>

          {/* Image Upload */}
          <div>
            <Label className="text-white text-lg">Foto e Skriptit</Label>
            <div className="mt-2">
              {imagePreview ? (
                <div className="relative inline-block">
                  <img src={imagePreview} alt="Preview" className="w-full max-w-md rounded-lg border border-zinc-800" />
                  <Button
                    type="button"
                    onClick={() => {
                      setImageFile(null);
                      setImagePreview(null);
                    }}
                    className="absolute top-2 right-2 bg-red-600 hover:bg-red-700"
                    size="icon"
                    data-testid="remove-image-button"
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              ) : (
                <div className="border-2 border-dashed border-zinc-800 rounded-lg p-8 text-center hover:border-red-600 transition-colors cursor-pointer">
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageChange}
                    className="hidden"
                    id="image-upload"
                    data-testid="image-input"
                  />
                  <label htmlFor="image-upload" className="cursor-pointer">
                    <Upload className="h-12 w-12 mx-auto text-zinc-600 mb-2" />
                    <p className="text-zinc-400">Kliko për të ngarkuar foto</p>
                  </label>
                </div>
              )}
            </div>
          </div>

          {/* Upload Method */}
          <div>
            <Label className="text-white text-lg">Lloji i Ngarkimit</Label>
            <div className="flex gap-4 mt-2">
              <Button
                type="button"
                onClick={() => setUploadMethod("file")}
                className={`flex-1 ${uploadMethod === "file" ? "bg-red-600 hover:bg-red-700" : "bg-zinc-900 hover:bg-zinc-800"}`}
                data-testid="upload-file-method"
              >
                Upload File
              </Button>
              <Button
                type="button"
                onClick={() => setUploadMethod("link")}
                className={`flex-1 ${uploadMethod === "link" ? "bg-red-600 hover:bg-red-700" : "bg-zinc-900 hover:bg-zinc-800"}`}
                data-testid="upload-link-method"
              >
                Link Eksternal
              </Button>
            </div>
          </div>

          {/* ZIP Upload or External Link */}
          {uploadMethod === "file" ? (
            <div>
              <Label className="text-white text-lg">Upload ZIP</Label>
              <div className="mt-2">
                {zipFile ? (
                  <div className="bg-zinc-900 border border-zinc-800 rounded-lg p-4 flex items-center justify-between">
                    <span className="text-white">{zipFile.name}</span>
                    <Button
                      type="button"
                      onClick={() => setZipFile(null)}
                      variant="ghost"
                      size="icon"
                      className="text-red-500 hover:text-red-600"
                      data-testid="remove-zip-button"
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                ) : (
                  <div className="border-2 border-dashed border-zinc-800 rounded-lg p-8 text-center hover:border-red-600 transition-colors cursor-pointer">
                    <input
                      type="file"
                      accept=".zip"
                      onChange={handleZipChange}
                      className="hidden"
                      id="zip-upload"
                      data-testid="zip-input"
                    />
                    <label htmlFor="zip-upload" className="cursor-pointer">
                      <Upload className="h-12 w-12 mx-auto text-zinc-600 mb-2" />
                      <p className="text-zinc-400">Kliko për të ngarkuar ZIP</p>
                    </label>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div>
              <Label htmlFor="external-link" className="text-white text-lg">Link Eksternal</Label>
              <Input
                id="external-link"
                type="url"
                placeholder="https://example.com/script.zip"
                value={formData.external_link}
                onChange={(e) => setFormData({ ...formData, external_link: e.target.value })}
                className="bg-zinc-900 border-zinc-800 text-white mt-2"
                data-testid="external-link-input"
              />
            </div>
          )}

          {/* YouTube URL */}
          <div>
            <Label htmlFor="youtube" className="text-white text-lg">YouTube Video (opsionale)</Label>
            <Input
              id="youtube"
              type="url"
              placeholder="https://www.youtube.com/watch?v=..."
              value={formData.youtube_url}
              onChange={(e) => setFormData({ ...formData, youtube_url: e.target.value })}
              className="bg-zinc-900 border-zinc-800 text-white mt-2"
              data-testid="youtube-input"
            />
          </div>

          {/* Submit Button */}
          <Button
            type="submit"
            className="w-full bg-red-600 hover:bg-red-700 text-white text-lg py-6"
            disabled={loading}
            data-testid="submit-button"
          >
            {loading ? "Duke ngarkuar..." : "Posto Skriptin"}
          </Button>
        </form>
      </div>
    </div>
  );
};

export default UploadScript;