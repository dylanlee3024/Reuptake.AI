import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Eye, EyeOff, Save, User, Moon, Share2, CreditCard, Zap, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import { useTheme } from "@/hooks/useTheme";
import { useSubscription } from "@/stores/subscriptionStore";
import { createPortalSession } from "@/services/subscriptionService";
import { Switch } from "@/components/ui/switch";
import { updateProfile as updateFirebaseProfile } from "firebase/auth";
import { auth } from "@/lib/firebase";
import { updateUserProfile } from "@/services/userService";
import { useNavigate } from "react-router-dom";
import { copyShareLink, getShareLink } from "@/services/shareService";

const SettingsPage = () => {
  const { user } = useAuth();
  const { theme, setTheme } = useTheme();
  const [displayName, setDisplayName] = useState(user?.displayName ?? "");
  const [institution, setInstitution] = useState(() => localStorage.getItem("user_institution") || "");
  const [portalLoading, setPortalLoading] = useState(false);
  const [shareLink, setShareLink] = useState("https://reuptake.ai/landing?share=true");
  const navigate = useNavigate();

  const {
    plan,
    status,
    currentPeriodEnd,
    promptsUsedToday,
    promptsPerDay,
    maxFreeChats,
    totalChatsCreated,
    fetchStatus
  } = useSubscription();

  useEffect(() => {
    if (user?.id) {
      fetchStatus(user.id);
    }
  }, [user?.id, fetchStatus]);

  useEffect(() => {
    setShareLink(getShareLink());
  }, []);

  const handlePortal = async () => {
    if (!user?.id) return;
    setPortalLoading(true);
    try {
      const url = await createPortalSession(user.id);
      window.location.href = url;
    } catch (error) {
      toast.error("Failed to load billing portal");
      setPortalLoading(false);
    }
  };

  const handleSaveProfile = async () => {
    try {
      if (displayName.trim() && auth.currentUser) {
        await updateFirebaseProfile(auth.currentUser, { displayName: displayName.trim() });
        await updateUserProfile(auth.currentUser.uid, { displayName: displayName.trim() });
      }
      localStorage.setItem("user_institution", institution.trim());
      toast.success("Profile settings saved");
    } catch (error) {
      console.error("Failed to update profile", error);
      toast.error("Could not save profile changes");
    }
  };

  const handleCopyShareLink = async () => {
    try {
      await copyShareLink();
      toast.success("Share link copied");
    } catch (error) {
      toast.error("Unable to copy share link");
    }
  };

  return (
    <div className="p-6 max-w-2xl space-y-6">
      <h2 className="text-xl font-bold">Settings</h2>

      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <User className="h-4 w-4" /> Profile
          </CardTitle>
          <CardDescription>Manage your account information</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="flex items-center gap-4">
            <Avatar className="h-16 w-16">
              <AvatarFallback className="bg-primary/10 text-primary text-lg font-semibold">
                {user?.initials ?? "?"}
              </AvatarFallback>
            </Avatar>
            <div className="space-y-1">
              <p className="font-medium">{user?.displayName ?? "Guest"}</p>
              <p className="text-sm text-muted-foreground">{institution || "No Institution"}</p>
              <p className="text-xs text-muted-foreground">{user?.email ?? ""}</p>
            </div>
          </div>
          <Separator />
          <div className="space-y-2">
            <Label htmlFor="display-name">Display Name</Label>
            <div className="flex gap-2">
              <Input
                id="display-name"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Dr. Jane Smith"
              />
              <Button size="sm" className="gap-1" onClick={handleSaveProfile}>
                <Save className="h-3.5 w-3.5" /> Save
              </Button>
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="institution">Institution Name</Label>
            <div className="flex gap-2">
              <Input
                id="institution"
                value={institution}
                onChange={(e) => setInstitution(e.target.value)}
                placeholder="University or Organization"
              />
              <Button size="sm" className="gap-1" onClick={handleSaveProfile}>
                <Save className="h-3.5 w-3.5" /> Save
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <CreditCard className="h-4 w-4" /> Subscription & Usage
          </CardTitle>
          <CardDescription>Manage your plan and view usage</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="flex items-start justify-between">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <h4 className="font-semibold text-lg capitalize">{plan} Plan</h4>
                {status === 'active' && (
                  <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400">
                    Active
                  </span>
                )}
              </div>
              <p className="text-sm text-muted-foreground">
                {plan === 'free'
                  ? 'Limited access to research chats.'
                  : `Next billing date: ${currentPeriodEnd ? new Date(currentPeriodEnd).toLocaleDateString() : 'N/A'}`
                }
              </p>
            </div>
            {plan === 'free' ? (
              <Button onClick={() => navigate('/pricing')} size="sm">
                <Zap className="h-3.5 w-3.5 mr-2" />
                Upgrade
              </Button>
            ) : (
              <Button variant="outline" size="sm" onClick={handlePortal} disabled={portalLoading}>
                {portalLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : 'Manage'}
              </Button>
            )}
          </div>

          <Separator />

          <div className="grid gap-4 md:grid-cols-2">
            <div className="p-4 rounded-lg bg-muted/50 border">
              <p className="text-xs font-medium mb-2 text-muted-foreground uppercase tracking-wide">Daily Prompts</p>
              <div className="flex items-baseline gap-1">
                <span className="text-2xl font-bold">{promptsUsedToday}</span>
                <span className="text-sm text-muted-foreground">
                  / {promptsPerDay === -1 ? '∞' : promptsPerDay}
                </span>
              </div>
              <div className="w-full bg-secondary h-1.5 rounded-full mt-2 overflow-hidden">
                <div
                  className="bg-primary h-full transition-all"
                  style={{ width: `${Math.min(100, (promptsUsedToday / (promptsPerDay === -1 ? 1000 : promptsPerDay)) * 100)}%` }}
                />
              </div>
            </div>

            <div className="p-4 rounded-lg bg-muted/50 border">
              <p className="text-xs font-medium mb-2 text-muted-foreground uppercase tracking-wide">Total Chats</p>
              <div className="flex items-baseline gap-1">
                <span className="text-2xl font-bold">{totalChatsCreated}</span>
                {maxFreeChats && (
                  <span className="text-sm text-muted-foreground">/ {maxFreeChats}</span>
                )}
              </div>
              {maxFreeChats && (
                <div className="w-full bg-secondary h-1.5 rounded-full mt-2 overflow-hidden">
                  <div
                    className="bg-primary h-full transition-all"
                    style={{ width: `${Math.min(100, (totalChatsCreated / maxFreeChats) * 100)}%` }}
                  />
                </div>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Moon className="h-4 w-4" /> Appearance
          </CardTitle>
          <CardDescription>Customize how the app looks</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <Label>Dark Mode</Label>
              <p className="text-sm text-muted-foreground">Adjust brightness for better viewing</p>
            </div>
            <Switch
              checked={theme === "dark"}
              onCheckedChange={(checked) => setTheme(checked ? "dark" : "light")}
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Share2 className="h-4 w-4" /> Share
          </CardTitle>
          <CardDescription>Invite colleagues to ReuptakeAI</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center gap-4">
            <Input value={shareLink} readOnly />
            <Button onClick={handleCopyShareLink}>
              Copy Link
            </Button>
          </div>
        </CardContent>
      </Card>

    </div >
  );
};

export default SettingsPage;
