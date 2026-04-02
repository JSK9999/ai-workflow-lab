import app from "./app";
import { startScheduler } from "./utils/scheduler";

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  startScheduler();
});
