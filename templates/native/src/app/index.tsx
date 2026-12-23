import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/")({
  component: HomePage,
});

function HomePage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50">
      <div className="text-center">
        <h1 className="text-4xl font-bold text-indigo-600">
          Selamat Datang di Nirmala
        </h1>
        <p className="mt-4 text-slate-600">
          Aplikasi murni Anda siap dibangun.
        </p>
      </div>
    </div>
  );
}
