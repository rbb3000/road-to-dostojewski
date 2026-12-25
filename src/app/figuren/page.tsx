import { loadCourse } from "@/lib/server-content";
import { FiguresClient } from "./figures-client";

export default function FigurenPage() {
  const course = loadCourse();
  return <FiguresClient figures={course.figures} />;
}
