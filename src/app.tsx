import ActivityFeed from "./components/activity-feed";

function App() {
  return (
    <main className="p-4 md:p-8">
      <div className="mx-auto max-w-4xl space-y-6">
        <h1 className="font-bold text-3xl tracking-tight">Activity Feed</h1>
        <ActivityFeed />
      </div>
    </main>
  );
}

export default App;
