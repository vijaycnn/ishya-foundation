import React from "react";
import { BiBlock, BiCheckCircle, BiLoaderAlt } from "react-icons/bi";

/**
 * Icon button for Active / In-active lists.
 * Shows the action that a click performs:
 *  - row Active    -> red "block" icon   = Mark In-active
 *  - row In-active -> green "check" icon = Mark Active
 */
const StatusActionIcon = ({ status, busy = false, onClick }) => {
  const isActive = status == 1;
  const label = isActive ? "Mark In-active" : "Mark Active";

  return (
    <button
      type="button"
      className="btn btn-icon p-1 border-0"
      title={busy ? "Updating..." : label}
      aria-label={label}
      disabled={busy}
      onClick={onClick}
      style={{ fontSize: "1.25rem", lineHeight: 1 }}
    >
      {busy ? (
        <BiLoaderAlt className="text-muted" />
      ) : isActive ? (
        <BiBlock className="text-danger" />
      ) : (
        <BiCheckCircle className="text-success" />
      )}
    </button>
  );
};

export default StatusActionIcon;
