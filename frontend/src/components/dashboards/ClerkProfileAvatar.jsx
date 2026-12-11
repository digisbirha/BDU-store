import { useEffect, useRef, useState } from "react";
import { useAuth } from "../../hooks/useAuth";
import { CLERK_PROFILE_PHOTO_KEY, PHOTO_UPDATED_EVENT, getInitials, getStoredPhoto } from "./clerkProfilePhoto";

export default function ClerkProfileAvatar({ displayName = "Clerk", profileLabel = "Clerk", className = "h-9 w-9", storageKey = CLERK_PROFILE_PHOTO_KEY, updatedEvent = PHOTO_UPDATED_EVENT }) {
  const { user } = useAuth();
  const [photo, setPhoto] = useState(() => getStoredPhoto(storageKey) || user?.profilePhoto || "");
  const inputRef = useRef(null);
  const initials = getInitials(displayName);

  useEffect(() => {
    const syncPhoto = () => setPhoto(getStoredPhoto(storageKey) || user?.profilePhoto || "");
    const openPhotoPicker = () => inputRef.current?.click();
    window.addEventListener("storage", syncPhoto);
    window.addEventListener(updatedEvent, syncPhoto);
    window.addEventListener(`bdu:open-photo:${storageKey}`, openPhotoPicker);
    return () => {
      window.removeEventListener("storage", syncPhoto);
      window.removeEventListener(updatedEvent, syncPhoto);
      window.removeEventListener(`bdu:open-photo:${storageKey}`, openPhotoPicker);
    };
  }, [storageKey, updatedEvent, user?.profilePhoto]);

  const handlePhotoSelection = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      event.target.value = "";
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      event.target.value = "";
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const imageData = String(reader.result || "");
      try {
        localStorage.setItem(storageKey, imageData);
        setPhoto(imageData);
        window.dispatchEvent(new Event(updatedEvent));
      } catch {
        setPhoto("");
      }
      event.target.value = "";
    };
    reader.readAsDataURL(file);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        className={`flex ${className} shrink-0 items-center justify-center overflow-hidden rounded-full border border-blue-200 bg-blue-100 text-[11px] font-black text-blue-800 shadow-sm transition hover:ring-2 hover:ring-blue-200`}
        aria-label={`Change ${profileLabel} profile photo`}
        title={`Change ${profileLabel} profile photo`}
      >
        {photo ? <img src={photo} alt={`${displayName} profile`} className="h-full w-full object-cover" /> : initials}
      </button>
      <input ref={inputRef} type="file" accept="image/*" className="hidden" onChange={handlePhotoSelection} aria-label={`Upload ${profileLabel} profile photo`} />
    </>
  );
}
