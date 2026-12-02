try {
  const response = await fetch("http://127.0.0.1:3947/api/health");
  if (!response.ok) process.exit(1);
} catch {
  process.exit(1);
}