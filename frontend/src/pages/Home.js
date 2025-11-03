import { useState, useEffect } from "react";
import axios from "axios";
import { API } from "../App";
import { useNavigate } from "react-router-dom";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Checkbox } from "@/components/ui/checkbox";
import { Search, Upload, LogOut, Download } from "lucide-react";
import { toast } from "sonner";

const DISCORD_URL = "https://discord.gg/McxgXb7q";
const YOUTUBE_URL = "https://www.youtube.com/@OpenDev_Fivem";

const Home = ({ user, setUser }) => {
  const navigate = useNavigate();
  const [scripts, setScripts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedScript, setSelectedScript] = useState(null);
  const [showVerification, setShowVerification] = useState(false);
  const [discordChecked, setDiscordChecked] = useState(false);
  const [youtubeChecked, setYoutubeChecked] = useState(false);
  const [scriptToDownload, setScriptToDownload] = useState(null);
  const [showInstallModal, setShowInstallModal] = useState(false);
  const [downloadData, setDownloadData] = useState(null);

  useEffect(() => {
    fetchScripts();
    fetchCategories();
  }, [selectedCategory, searchQuery]);

  const fetchScripts = async () => {
    try {
      const params = {};
      if (selectedCategory && selectedCategory !== "all") params.category = selectedCategory;
      if (searchQuery) params.search = searchQuery;
      const res = await axios.get(`${API}/scripts`, { params });
      setScripts(res.data);
    } catch (error) {
      console.error("Error fetching scripts:", error);
    }
  };

  const fetchCategories = async () => {
    try {
      const res = await axios.get(`${API}/categories`);
      setCategories(res.data);
    } catch (error) {
      console.error("Error fetching categories:", error);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    setUser(null);
    toast.success("Logged out successfully");
  };

  const handleScriptClick = (script) => {
    setSelectedScript(script);
  };

  const handleInstallClick = () => {
    if (!user) {
      toast.error("Please login to download scripts");
      navigate('/auth');
      return;
    }
    setShowVerification(true);
  };

  const handleContinue = () => {
    if (!discordChecked || !youtubeChecked) {
      toast.error("Please complete both verification steps");
      return;
    }
    setShowVerification(false);
    handleDownload();
  };

  const handleDownload = async () => {
    try {
      const res = await axios.post(`${API}/scripts/${selectedScript.id}/download`);
      
      if (res.data.zip_file_data) {
        // Download ZIP file
        const link = document.createElement('a');
        link.href = `data:application/zip;base64,${res.data.zip_file_data}`;
        link.download = res.data.zip_file_name || 'script.zip';
        link.click();
        toast.success("Script downloaded successfully!");
      } else if (res.data.external_link) {
        window.open(res.data.external_link, '_blank');
        toast.success("Opening external link...");
      }
      
      setDiscordChecked(false);
      setYoutubeChecked(false);
    } catch (error) {
      toast.error("Error downloading script");
      console.error(error);
    }
  };

  return (
    <div className="min-h-screen bg-black">
      {/* Header */}
      <header className="border-b border-zinc-800 bg-black/50 backdrop-blur-sm sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <img 
              src="https://customer-assets.emergentagent.com/job_7d12804d-5532-4102-85b5-6f54532985cd/artifacts/hn8qli9z_logo.png" 
              alt="openDEV" 
              className="h-10 w-10"
            />
            <h1 className="text-2xl font-bold text-white">openDEV</h1>
          </div>
          
          <div className="flex items-center gap-4">
            {user ? (
              <>
                <span className="text-zinc-400">Welcome, {user.username}</span>
                <Button 
                  onClick={() => navigate('/upload')} 
                  className="bg-red-600 hover:bg-red-700 text-white"
                  data-testid="upload-button"
                >
                  <Upload className="h-4 w-4 mr-2" />
                  Upload Script
                </Button>
                <Button 
                  onClick={handleLogout} 
                  variant="outline" 
                  className="border-zinc-700 text-zinc-300 hover:bg-zinc-800"
                  data-testid="logout-button"
                >
                  <LogOut className="h-4 w-4 mr-2" />
                  Logout
                </Button>
              </>
            ) : (
              <Button 
                onClick={() => navigate('/auth')} 
                className="bg-red-600 hover:bg-red-700 text-white"
                data-testid="login-button"
              >
                Login / Register
              </Button>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="py-16 px-4 bg-gradient-to-b from-red-950/20 to-black">
        <div className="container mx-auto text-center">
          <h2 className="text-5xl md:text-6xl font-bold text-white mb-4">
            Free FiveM Scripts
          </h2>
          <p className="text-xl text-zinc-400 mb-8">
            Download and share the best FiveM resources
          </p>
        </div>
      </section>

      {/* Search & Filter */}
      <div className="container mx-auto px-4 py-8">
        <div className="flex flex-col md:flex-row gap-4 mb-8">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-zinc-500 h-5 w-5" />
            <Input
              placeholder="Search scripts..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 bg-zinc-900 border-zinc-800 text-white"
              data-testid="search-input"
            />
          </div>
          <Select value={selectedCategory} onValueChange={setSelectedCategory}>
            <SelectTrigger className="w-full md:w-[200px] bg-zinc-900 border-zinc-800 text-white" data-testid="category-select">
              <SelectValue placeholder="All Categories" />
            </SelectTrigger>
            <SelectContent className="bg-zinc-900 border-zinc-800">
              <SelectItem value="all">All Categories</SelectItem>
              {categories.map(cat => (
                <SelectItem key={cat} value={cat}>{cat}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Scripts Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {scripts.map(script => (
            <div
              key={script.id}
              onClick={() => handleScriptClick(script)}
              className="bg-zinc-900 border border-zinc-800 rounded-lg overflow-hidden hover:border-red-600 transition-all cursor-pointer group"
              data-testid={`script-card-${script.id}`}
            >
              <div className="aspect-video bg-zinc-800 overflow-hidden">
                {script.image_url ? (
                  <img 
                    src={script.image_url} 
                    alt={script.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-zinc-600">
                    No Image
                  </div>
                )}
              </div>
              <div className="p-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs bg-red-600 text-white px-2 py-1 rounded">
                    {script.category}
                  </span>
                  <span className="text-xs text-zinc-500">
                    {script.downloads} downloads
                  </span>
                </div>
                <h3 className="text-lg font-semibold text-white mb-2">{script.title}</h3>
                <p className="text-sm text-zinc-400 line-clamp-2">{script.description}</p>
                <p className="text-xs text-zinc-600 mt-2">by {script.author_username}</p>
              </div>
            </div>
          ))}
        </div>

        {scripts.length === 0 && (
          <div className="text-center py-16">
            <p className="text-zinc-500 text-lg">No scripts found</p>
          </div>
        )}
      </div>

      {/* Script Detail Modal */}
      <Dialog open={!!selectedScript && !showVerification} onOpenChange={() => setSelectedScript(null)}>
        <DialogContent className="bg-zinc-900 border-zinc-800 text-white max-w-4xl max-h-[90vh] overflow-y-auto">
          {selectedScript && (
            <>
              <DialogHeader>
                <DialogTitle className="text-2xl font-bold">{selectedScript.title}</DialogTitle>
              </DialogHeader>
              
              {/* YouTube Video */}
              {selectedScript.youtube_url && (
                <div className="aspect-video bg-black rounded-lg overflow-hidden mb-4">
                  <iframe
                    width="100%"
                    height="100%"
                    src={selectedScript.youtube_url.replace('watch?v=', 'embed/')}
                    title="YouTube video"
                    frameBorder="0"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  ></iframe>
                </div>
              )}

              {/* Script Image */}
              {selectedScript.image_url && (
                <div className="mb-4">
                  <img 
                    src={selectedScript.image_url} 
                    alt={selectedScript.title}
                    className="w-full rounded-lg"
                  />
                </div>
              )}

              <div className="space-y-4">
                <div>
                  <h3 className="text-lg font-semibold mb-2">Përshkrimi</h3>
                  <p className="text-zinc-400">{selectedScript.description}</p>
                </div>

                {selectedScript.features.length > 0 && (
                  <div>
                    <h3 className="text-lg font-semibold mb-2">Karakteristikat</h3>
                    <ul className="list-disc list-inside text-zinc-400 space-y-1">
                      {selectedScript.features.map((feature, idx) => (
                        <li key={idx}>{feature}</li>
                      ))}
                    </ul>
                  </div>
                )}

                <div>
                  <h3 className="text-lg font-semibold mb-2">Udhëzimet e Instalimit</h3>
                  <p className="text-zinc-400 whitespace-pre-line">{selectedScript.installation_steps}</p>
                </div>

                <Button 
                  onClick={handleInstallClick}
                  className="w-full bg-red-600 hover:bg-red-700 text-white text-lg py-6"
                  data-testid="install-button"
                >
                  <Download className="mr-2 h-5 w-5" />
                  Posto Skriptin
                </Button>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Verification Modal */}
      <Dialog open={showVerification} onOpenChange={setShowVerification}>
        <DialogContent className="bg-zinc-900 border-zinc-800 text-white max-w-2xl">
          <DialogHeader>
            <DialogTitle className="text-2xl font-bold text-center mb-4">Verification Required</DialogTitle>
          </DialogHeader>
          
          <p className="text-center text-zinc-400 mb-6">
            To download scripts, you must join our Discord server and subscribe to our YouTube channel.
          </p>

          {/* Discord */}
          <div className="bg-black border border-zinc-800 rounded-lg p-6 mb-4">
            <div className="flex items-center gap-4 mb-4">
              <div className="bg-blue-600 p-3 rounded-lg">
                <svg className="w-8 h-8 text-white" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515a.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0a12.64 12.64 0 0 0-.617-1.25a.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057a19.9 19.9 0 0 0 5.993 3.03a.078.078 0 0 0 .084-.028a14.09 14.09 0 0 0 1.226-1.994a.076.076 0 0 0-.041-.106a13.107 13.107 0 0 1-1.872-.892a.077.077 0 0 1-.008-.128a10.2 10.2 0 0 0 .372-.292a.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127a12.299 12.299 0 0 1-1.873.892a.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028a19.839 19.839 0 0 0 6.002-3.03a.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419c0-1.333.956-2.419 2.157-2.419c1.21 0 2.176 1.096 2.157 2.42c0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419c0-1.333.955-2.419 2.157-2.419c1.21 0 2.176 1.096 2.157 2.42c0 1.333-.946 2.418-2.157 2.418z"/>
                </svg>
              </div>
              <div className="flex-1">
                <h3 className="text-lg font-semibold">Join Discord Server</h3>
                <p className="text-sm text-zinc-500">Join our community</p>
              </div>
            </div>
            <Button 
              onClick={() => window.open(DISCORD_URL, '_blank')}
              className="w-full bg-blue-600 hover:bg-blue-700 mb-3"
              data-testid="discord-join-button"
            >
              Join Server
            </Button>
            <div className="flex items-center space-x-2">
              <Checkbox 
                id="discord" 
                checked={discordChecked}
                onCheckedChange={setDiscordChecked}
                data-testid="discord-checkbox"
              />
              <label htmlFor="discord" className="text-sm text-zinc-400">
                I have joined the Discord server
              </label>
            </div>
          </div>

          {/* YouTube */}
          <div className="bg-black border border-zinc-800 rounded-lg p-6 mb-6">
            <div className="flex items-center gap-4 mb-4">
              <div className="bg-red-600 p-3 rounded-lg">
                <svg className="w-8 h-8 text-white" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/>
                </svg>
              </div>
              <div className="flex-1">
                <h3 className="text-lg font-semibold">Subscribe to YouTube</h3>
                <p className="text-sm text-zinc-500">Subscribe to our channel</p>
              </div>
            </div>
            <Button 
              onClick={() => window.open(YOUTUBE_URL, '_blank')}
              className="w-full bg-red-600 hover:bg-red-700 mb-3"
              data-testid="youtube-subscribe-button"
            >
              Subscribe
            </Button>
            <div className="flex items-center space-x-2">
              <Checkbox 
                id="youtube" 
                checked={youtubeChecked}
                onCheckedChange={setYoutubeChecked}
                data-testid="youtube-checkbox"
              />
              <label htmlFor="youtube" className="text-sm text-zinc-400">
                I have subscribed to the YouTube channel
              </label>
            </div>
          </div>

          <Button 
            onClick={handleContinue}
            disabled={!discordChecked || !youtubeChecked}
            className="w-full bg-red-600 hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed"
            data-testid="verification-continue-button"
          >
            Continue
          </Button>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Home;