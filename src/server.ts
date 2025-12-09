import "dotenv/config";
import app from './app';
import * as fs from 'fs';
import * as path from 'path';

const PORT = process.env.PORT || 5000;

const tempDir = path.join(__dirname, '..', 'temp');
if (!fs.existsSync(tempDir)) {
  fs.readdirSync(tempDir).forEach(file => {
    if (file.endsWith('.py')) {
      fs.unlinkSync(path.join(tempDir, file));
    }
  });
  console.log('[Startup] Cleaned up temporary Python files.');
}

app.listen(PORT, () => {
 console.log(`🚀Server is running on port ${PORT}`);
});
