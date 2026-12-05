import { motion } from "motion/react";

/* One chevron. Open dock: it points right (send the dock away). Closed: it points left (bring it back).
   The turn is the only animation, and it runs only when the dock opens or closes. */
export default function DockToggleIcon({ open = true, size = 19 }) {
  return (
    <motion.svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      initial={false}
      animate={{ rotate: open ? 0 : 180 }}
      transition={{ type: "spring", stiffness: 300, damping: 26, mass: 0.8 }}
    >
      <path d="M9.5 6l6 6-6 6" />
    </motion.svg>
  );
}
