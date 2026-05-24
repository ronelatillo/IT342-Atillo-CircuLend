import electronics from "@/assets/electronics.png"
import exercise from "@/assets/exercise.png"
import sports from "@/assets/sports.png"
import technology from "@/assets/technology.png"
import instruments from "@/assets/instruments.png"

const ICONS_CATEGORY = {
  electronics: electronics,
  sports: sports,
  technology: technology,
  exercise: exercise,
  instruments: instruments,
};

const normalizeCategory = (value = "") => String(value).trim().toLowerCase();

export function getCategoryIcon(categoryName) {
  return ICONS_CATEGORY[normalizeCategory(categoryName)];
}
