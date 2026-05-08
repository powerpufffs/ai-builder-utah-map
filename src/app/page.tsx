export default function Home() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-6 text-foreground">
      <section className="flex max-w-2xl flex-col gap-4 text-center">
        <p className="text-sm font-medium text-muted-foreground">
          Startup State Map
        </p>
        <h1 className="text-4xl font-semibold tracking-tight">
          Repo setup checkpoint.
        </h1>
        <p className="text-base leading-7 text-muted-foreground">
          Core product surfaces are intentionally unimplemented until the data
          model, map strategy, and claim workflow are locked.
        </p>
      </section>
    </main>
  );
}
