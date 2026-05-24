import checkIcon from "@/assets/check.png";
import borrowedIcon from "@/assets/borrowedicon.png";
import maintenanceIcon from "@/assets/square.png";

const STATUS_META = {
  AVAILABLE: {
    label: "Available",
    className: "available",
    icon: checkIcon,
  },
  BORROWED: {
    label: "Borrowed",
    className: "borrowed",
    icon: borrowedIcon,
  },
  MAINTENANCE: {
    label: "Maintenance",
    className: "maintenance",
    icon: maintenanceIcon,
  },
};

export function getItemStatusMeta(status) {
  const key = String(status || "").toUpperCase();
  return STATUS_META[key] || STATUS_META.MAINTENANCE;
}
