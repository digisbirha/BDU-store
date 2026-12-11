export const CLERK_PROFILE_PHOTO_KEY = "clerkProfilePhoto";
export const PHOTO_UPDATED_EVENT = "bdu:clerk-photo-updated";

export function getStoredPhoto(storageKey = CLERK_PROFILE_PHOTO_KEY) {
  if (typeof window === "undefined") return "";

  try {
    return localStorage.getItem(storageKey) || "";
  } catch {
    return "";
  }
}

export function getInitials(name) {
  return (name || "Clerk")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase() || "CL";
}