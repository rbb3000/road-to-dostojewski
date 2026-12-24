import { loadCourse } from "@/lib/server-content";

export default function FigurenPage() {
  const course = loadCourse();
  return (
    <div className="stack">
      <h1>Figuren</h1>
      {course.figures.map((figure) => (
        <section key={figure.id}>
          <p lang="ru">{figure.name}</p>
          <p className="muted">{figure.forms.join(" · ")}</p>
          <p className="muted">{figure.note}</p>
        </section>
      ))}
    </div>
  );
}
