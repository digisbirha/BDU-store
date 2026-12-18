import { useEffect, useRef, useState } from "react";
import { Camera } from "lucide-react";
import { useAuth } from "../../hooks/useAuth";
import authService from "../../services/authService";
import { CLERK_PROFILE_PHOTO_KEY, PHOTO_UPDATED_EVENT, getInitials } from "./clerkProfilePhoto";

export default function ClerkProfileAvatar({ displayName = "Clerk", profileLabel = "Clerk", className = "h-9 w-9", storageKey = CLERK_PROFILE_PHOTO_KEY, updatedEvent = PHOTO_UPDATED_EVENT, onPhotoChange, interactive = true }) {
  const { user, login } = useAuth();
  const [photo, setPhoto] = useState(() => user?.profilePhoto || "");
  const [uploadError, setUploadError] = useState("");
  const [savingPhoto, setSavingPhoto] = useState(false);
  const inputRef = useRef(null);
  const initials = getInitials(displayName);

  useEffect(() => {
    const syncPhoto = () => setPhoto(user?.profilePhoto || "");
    const openPhotoPicker = () => inputRef.current?.click();
    window.addEventListener("storage", syncPhoto);
    window.addEventListener(updatedEvent, syncPhoto);
    window.addEventListener(`bdu:open-photo:${storageKey}`, openPhotoPicker);
    return () => {
      window.removeEventListener("storage", syncPhoto);
      window.removeEventListener(updatedEvent, syncPhoto);
      window.removeEventListener(`bdu:open-photo:${storageKey}`, openPhotoPicker);
    };
  }, [storageKey, updatedEvent, onPhotoChange, user?.profilePhoto]);

  const handlePhotoSelection = (event) => {
    const input = event.currentTarget;
    const file = event.target.files?.[0];
    if (!file) return;
    setUploadError("");
    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
      setUploadError("Choose a PNG, JPEG, or WebP image.");
      input.value = "";
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setUploadError("The image must be 2 MB or smaller.");
      input.value = "";
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => {
      setUploadError("The image could not be read. Please choose another file.");
      input.value = "";
    };
    reader.onload = async () => {
      const imageData = String(reader.result || "");
      if (!imageData.startsWith("data:image/")) {
        setUploadError("The selected file could not be read as an image.");
        input.value = "";
        return;
      }
      try {
        if (onPhotoChange) {
          setSavingPhoto(true);
          await onPhotoChange(imageData);
        } else {
          const updatedUser = await authService.updateProfilePhoto(user, imageData);
          login(updatedUser);
        }
        setPhoto(onPhotoChange ? imageData : user?.profilePhoto || imageData);
        window.dispatchEvent(new Event(updatedEvent));
      } catch (error) {
        setUploadError(error.response?.data?.message || error.message || "The profile photo could not be saved.");
      } finally {
        setSavingPhoto(false);
        input.value = "";
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <span className="relative inline-flex">
      {interactive ? (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={savingPhoto}
          aria-busy={savingPhoto}
          className={`relative flex ${className} shrink-0 items-center justify-center overflow-hidden rounded-full border border-blue-200 bg-blue-100 text-[11px] font-black text-blue-800 shadow-sm transition hover:ring-2 hover:ring-blue-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 disabled:cursor-wait disabled:opacity-70`}
          aria-label={`Change ${profileLabel} profile photo`}
          title={`Change ${profileLabel} profile photo`}
        >
          {photo ? <img src={photo} alt={`${displayName} profile`} className="h-full w-full object-cover" /> : initials}
          {savingPhoto && <span className="absolute inset-0 flex items-center justify-center bg-slate-950/60 text-[8px] font-bold text-white">Saving</span>}
          {onPhotoChange && !savingPhoto && <span className="absolute bottom-0 right-0 flex h-4 w-4 items-center justify-center rounded-full border border-white bg-slate-800 text-white"><Camera className="h-2.5 w-2.5" aria-hidden="true" /></span>}
        </button>
      ) : (
        <span
          className={`relative flex ${className} shrink-0 items-center justify-center overflow-hidden rounded-full border border-blue-200 bg-blue-100 text-[11px] font-black text-blue-800 shadow-sm`}
          aria-label={`${displayName} profile`}
        >
        {photo ? <img src={photo} alt={`${displayName} profile`} className="h-full w-full object-cover" /> : initials}
        </span>
      )}
      {interactive && <input ref={inputRef} type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={handlePhotoSelection} aria-label={`Upload ${profileLabel} profile photo`} />}
      {uploadError && <span role="alert" className="absolute left-0 top-full z-[70] mt-1 w-48 rounded-lg border border-rose-200 bg-rose-50 p-2 text-left text-[10px] font-semibold leading-4 text-rose-700 shadow-lg">{uploadError}</span>}
    </span>
  );
}
