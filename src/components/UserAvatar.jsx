import React, { useState } from "react";

// Shows the user's picture, or their initial when there is none or it fails.
const UserAvatar = ({ user, className = "" }) => {
  const [failedUrl, setFailedUrl] = useState(null);
  const url = user?.avatar;

  if (url && url !== failedUrl) {
    return (
      <img
        src={url}
        alt={user.name || "User"}
        referrerPolicy="no-referrer"
        onError={() => setFailedUrl(url)}
        className={`rounded-full object-cover ${className}`}
      />
    );
  }

  return (
    <div
      className={`rounded-full bg-indigo-600 text-white font-semibold flex items-center justify-center ${className}`}
    >
      {(user?.name || "?").charAt(0).toUpperCase()}
    </div>
  );
};

export default UserAvatar;
