import { MARKETING_ORIGIN } from "@/lib/site-host";
import { useUserView } from "@/lib/user-view";
import { confirmDialog } from "@/components/shared/ConfirmHost";
import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import type { User } from "@supabase/supabase-js";
import {
  LogOut,
  Settings,
  UserRound,
  Save,
  Trash2,
  LoaderCircle,
  MapPin,
  Check,
  Mail,
  Info,
  ChevronDown,
  CircleUserRound,
  Dumbbell,
} from "lucide-react";
import { Drawer, DrawerContent, DrawerHeader, DrawerNested, DrawerTitle } from "@/components/ui/drawer";
import { Suspense } from "react";
import { useIsAdmin } from "@/lib/roles";
import { canEditLocationEquipment } from "@/lib/exercise-locations";
import { LocationEquipmentEditor } from "@/components/settings/LocationEquipmentEditor";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import rappSolutionsMark from "@/assets/RS_64.png";
import { useLanguage, LanguageMenuSub } from "@/lib/i18n";
import {
  emptyTrainingProfile,
  trainingProfileSchema,
  type TrainingProfile,
} from "@/lib/training-profile";
import { gymsQuery } from "@/lib/gym";
import { useSelectedGym } from "@/hooks/use-gym";

import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useAvatarUrl } from "@/lib/avatar";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ContactDialog } from "@/components/shared/ContactDialog";
import { AccountControls } from "@/components/settings/AccountControls";
import { LocationCreateForm, useLocationCreateAccess } from "@/components/settings/LocationCreateForm";
import { OPEN_ACCOUNT_EVENT } from "@/components/shared/SupporterLink";

export function ProfileMenu({ user, onSignOut }: { user: User; onSignOut: () => Promise<void> }) {
  const { t } = useLanguage();
  const { readOnly, view } = useUserView();
  const qc = useQueryClient();
  const { data: gyms = [] } = useQuery(gymsQuery);
  const [gymId, setGym] = useSelectedGym();
  const canCreateLocation = useLocationCreateAccess(readOnly ? null : user.id);
  const currentGym = gyms.find((g) => g.id === gymId);
  useEffect(() => {
    const fallback = gyms.find((g) => g.is_default) ?? gyms[0];
    if (fallback && !currentGym) setGym(fallback.id);
  }, [gyms, currentGym, setGym]);
  const avatarUrl = useAvatarUrl(user);
  const [gymOpen, setGymOpen] = useState(false);
  const { isAdmin } = useIsAdmin();
  const [equipmentGymId, setEquipmentGymId] = useState<string | null>(null);
  const equipmentGym = gyms.find((g) => g.id === equipmentGymId);
  const [contactOpen, setContactOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  useEffect(() => {
    const open = () => void edit();
    window.addEventListener(OPEN_ACCOUNT_EVENT, open);
    return () => window.removeEventListener(OPEN_ACCOUNT_EVENT, open);
  }, []);
  const [busy, setBusy] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [profile, setProfile] = useState<TrainingProfile>(emptyTrainingProfile);
  const actorName =
    typeof user.user_metadata["full_name"] === "string"
      ? user.user_metadata["full_name"]
      : typeof user.user_metadata["name"] === "string"
        ? user.user_metadata["name"]
        : (user.email ?? "");
  const name = readOnly ? view?.name || view?.email || actorName : actorName;
  const email = readOnly ? view?.email : user.email;
  const initials = name
    .split(/[\s@]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
  async function edit() {
    setAccountOpen(true);
    setBusy(true);
    setLoaded(false);
    try {
      const { data, error } = await supabase
        .from("training_profiles")
        .select("*")
        .eq("user_id", view?.userId ?? user.id)
        .maybeSingle();
      if (error) throw error;
      setProfile(data ? trainingProfileSchema.parse(data) : { ...emptyTrainingProfile });
      setLoaded(true);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t("profileMenu.couldNotOpenProfile"));
    } finally {
      setBusy(false);
    }
  }
  async function save() {
    if (readOnly) return;
    const parsed = trainingProfileSchema.safeParse(profile);
    if (!parsed.success) {
      toast.error(t("profileMenu.checkBirthYearHeightAnd"));
      return;
    }
    setBusy(true);
    try {
      const { error } = await supabase
        .from("training_profiles")
        .upsert({ ...parsed.data, user_id: user.id, updated_at: new Date().toISOString() });
      if (error) throw error;
      toast.success(t("profileMenu.profileSaved"));
      await qc.invalidateQueries({ queryKey: ["training-profile"] });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t("profileMenu.couldNotSave"));
    } finally {
      setBusy(false);
    }
  }
  async function remove() {
    if (readOnly) return;
    if (!(await confirmDialog(t("profileMenu.deleteYourTrainingProfileLogs")))) return;
    setBusy(true);
    try {
      const { error } = await supabase.from("training_profiles").delete().eq("user_id", user.id);
      if (error) throw error;
      setProfile({ ...emptyTrainingProfile });
      toast.success(t("profileMenu.profileDataDeleted"));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t("profileMenu.couldNotDelete"));
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="flex min-w-0 items-center gap-2">
      {gyms.length > 0 && (
        <button
          type="button"
          onClick={() => setGymOpen(true)}
          aria-label={`${t("common.location")}: ${currentGym?.name ?? ""}`}
          className="flex h-8 max-w-[9rem] items-center gap-1 rounded-full border border-brand-yellow/60 bg-brand-royal/70 px-2.5 text-xs font-medium text-brand-yellow hover:bg-brand-royal sm:max-w-[14rem]"
        >
          <MapPin className="size-3.5 shrink-0" />
          <span className="truncate">{currentGym?.name ?? ""}</span>
          <ChevronDown className="size-3.5 shrink-0" />
        </button>
      )}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            aria-label={t("profileMenu.myAccount")}
            title={t("profileMenu.myAccount")}
            className="shrink-0 rounded-full text-brand-yellow hover:bg-brand-royal hover:text-brand-yellow"
          >
            <Avatar className="size-9 border-2 border-brand-yellow">
              {!readOnly && avatarUrl && (
                <AvatarImage src={avatarUrl} alt="" referrerPolicy="no-referrer" />
              )}
              <AvatarFallback className="bg-brand-royal text-sm font-semibold text-brand-yellow">
                {initials || <UserRound className="size-5" />}
              </AvatarFallback>
            </Avatar>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-64 max-w-[calc(100vw-2rem)]">
          <DropdownMenuLabel>
            <span className="block break-words">{name}</span>
            {email !== name && (
              <span className="block break-words text-xs font-normal text-muted-foreground">
                {email}
              </span>
            )}
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem className="h-12" onSelect={() => void edit()}>
            <CircleUserRound />
            {t("account.manage")}
          </DropdownMenuItem>
          <DropdownMenuItem asChild className="h-12">
            <Link to="/settings">
              <Settings />
              {t("profileMenu.settings")}
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem
            className="h-12"
            disabled={readOnly}
            onSelect={() => setContactOpen(true)}
          >
            <Mail />
            {t("contact.menu")}
          </DropdownMenuItem>
          <DropdownMenuItem asChild className="h-12">
            <a href={MARKETING_ORIGIN} target="_blank" rel="noopener noreferrer">
              <Info />
              {t("profileMenu.meet")}
            </a>
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <LanguageMenuSub />
          <DropdownMenuSeparator />
          <DropdownMenuItem className="h-12" onSelect={() => void onSignOut()}>
            <LogOut />
            {t("profileMenu.signOut")}
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <a
            href="https://rappsol.com"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center gap-1.5 whitespace-nowrap min-h-12 rounded-sm px-2 text-[11px] text-muted-foreground hover:bg-accent"
          >
            <img
              src={rappSolutionsMark}
              alt="Rapp Solutions AB"
              width={64}
              height={64}
              className="size-5 shrink-0 rounded-[5px] ring-1 ring-foreground/10"
            />
            <span>
              Provided by{" "}
              <span className="font-semibold text-foreground/80">Rapp Solutions AB</span>
            </span>
          </a>
        </DropdownMenuContent>
      </DropdownMenu>
      <Drawer open={gymOpen} onOpenChange={setGymOpen}>
        <DrawerContent>
          <DrawerHeader>
            <DrawerTitle>{t("common.location")}</DrawerTitle>
          </DrawerHeader>
          <div className="max-h-[60dvh] space-y-1 overflow-y-auto px-4 pb-6">
            {gyms.map((g) => (
              <div key={g.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  setGym(g.id);
                  setGymOpen(false);
                }}
                className="flex min-h-12 w-full items-center gap-3 rounded-lg px-3 text-left hover:bg-muted"
                aria-pressed={g.id === gymId}
              >
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium">{g.name}</span>
                  {g.description && (
                    <span className="block truncate text-xs text-muted-foreground">
                      {g.description}
                    </span>
                  )}
                </span>
                {g.id === gymId && <Check className="size-5 shrink-0 text-primary" />}
              </button>
              {canEditLocationEquipment(g, { userId: user.id, isAdmin, readOnly }) ? (
                <Button
                  size="icon"
                  variant="ghost"
                  className="shrink-0"
                  aria-label={t("locationsManager.editEquipment", { name: g.name })}
                  onClick={() => setEquipmentGymId(g.id)}
                >
                  <Dumbbell />
                </Button>
              ) : (
                <span className="size-9" />
              )}
              </div>
            ))}
            {canCreateLocation && !readOnly && (
              <div className="border-t pt-3">
                <LocationCreateForm
                  owner={user.id}
                  canCreate={canCreateLocation}
                  readOnly={readOnly}
                  onAdded={(id) => {
                    setGym(id);
                    setGymOpen(false);
                  }}
                />
              </div>
            )}
          </div>
          <DrawerNested open={!!equipmentGym} onOpenChange={(o) => !o && setEquipmentGymId(null)}>
            <DrawerContent>
              <DrawerHeader>
                <DrawerTitle>
                  {equipmentGym ? t("locationsManager.editEquipment", { name: equipmentGym.name }) : ""}
                </DrawerTitle>
              </DrawerHeader>
              <div className="max-h-[70dvh] overflow-y-auto px-4 pb-6">
                {equipmentGym && (
                  <Suspense fallback={<LoaderCircle className="mx-auto size-5 animate-spin" />}>
                    <LocationEquipmentEditor gym={equipmentGym} />
                  </Suspense>
                )}
              </div>
            </DrawerContent>
          </DrawerNested>
        </DrawerContent>
      </Drawer>
      <ContactDialog
        open={contactOpen}
        onOpenChange={setContactOpen}
      />
      <AccountControls
        userId={user.id}
        consentUserId={view?.userId ?? user.id}
        readOnly={readOnly}
        open={accountOpen}
        onOpenChange={(value) => {
          if (!busy) setAccountOpen(value);
        }}
        onDeleted={onSignOut}
      >
        <section className="space-y-3 rounded-lg border p-3">
          <h3 className="font-semibold">{t("profileMenu.trainingProfileSection")}</h3>
          <p className="text-xs text-muted-foreground">
            {t("profileMenu.allDetailsAreOptionalAnd")}
          </p>
          {!loaded ? (
            <LoaderCircle className="size-6 animate-spin" />
          ) : (
            <form
              className="space-y-4"
              onSubmit={(event) => {
                event.preventDefault();
                if (!busy && !readOnly) void save();
              }}
            >
              <div className="grid grid-cols-3 gap-3">
                {(
                  [
                    ["birth_year", t("profileMenu.birthYear"), 1900, new Date().getFullYear(), 1],
                    ["height_cm", t("profileMenu.heightCm"), 30, 300, 0.1],
                    ["weight_kg", t("common.weightKg"), 1, 500, 0.1],
                  ] as const
                ).map(([field, label, min, max, step]) => (
                  <div key={field} className="space-y-1">
                    <Label htmlFor={`profile-${field}`}>{label}</Label>
                    <Input
                      id={`profile-${field}`}
                      type="number"
                      min={min}
                      max={max}
                      step={step}
                      value={profile[field] ?? ""}
                      disabled={readOnly || busy}
                      onChange={(event) =>
                        setProfile((old) => ({
                          ...old,
                          [field]: event.target.value === "" ? null : Number(event.target.value),
                        }))
                      }
                    />
                  </div>
                ))}
              </div>
              {(
                [
                  ["experience", t("profileMenu.trainingExperience"), 1000],
                  ["preferences", t("profileMenu.preferences"), 2000],
                  ["limitations", t("profileMenu.problemsLimitations"), 2000],
                ] as const
              ).map(([field, label, max]) => (
                <div key={field} className="space-y-1">
                  <Label htmlFor={`profile-${field}`}>{label}</Label>
                  <Textarea
                    id={`profile-${field}`}
                    rows={2}
                    maxLength={max}
                    disabled={readOnly || busy}
                    value={profile[field]}
                    onChange={(event) =>
                      setProfile((old) => ({ ...old, [field]: event.target.value }))
                    }
                  />
                </div>
              ))}
              <div className="space-y-1">
                <Label htmlFor="profile-pace">{t("profileMenu.trainingPace")}</Label>
                <select
                  id="profile-pace"
                  className="h-11 w-full rounded-md border border-input bg-background px-3 text-sm"
                  value={profile.pace}
                  disabled={readOnly || busy}
                  onChange={(event) =>
                    setProfile((old) => ({
                      ...old,
                      pace: event.target.value as TrainingProfile["pace"],
                    }))
                  }
                >
                  <option value="">{t("profileMenu.notSet")}</option>
                  <option value="relaxed">{t("profileMenu.relaxedLongRests")}</option>
                  <option value="normal">{t("profileMenu.normal")}</option>
                  <option value="intense">{t("profileMenu.intenseShortRests")}</option>
                </select>
              </div>
              <p className="text-xs leading-relaxed text-muted-foreground">
                {t("profileMenu.whenYouRequestAiAdvice")}
              </p>
              <Button type="submit" disabled={readOnly || busy} className="w-full">
                <Save className="size-4" />
                {t("profileMenu.saveProfile")}
              </Button>
              <Button
                type="button"
                variant="ghost"
                disabled={readOnly || busy}
                onClick={() => void remove()}
                className="w-full text-destructive"
              >
                <Trash2 className="size-4" />
                {t("profileMenu.deleteProfileData")}
              </Button>
            </form>
          )}
        </section>
      </AccountControls>
    </div>
  );
}
