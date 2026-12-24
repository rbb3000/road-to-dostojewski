import { ReviewClient } from "./review-client";
import { loadCourse } from "@/lib/server-content";

export default function WiederholenPage() {
  const course = loadCourse();
  return <ReviewClient glossary={course.glossary} />;
}
