import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const walk = (dir, done) => {
  let results = [];
  fs.readdir(dir, (err, list) => {
    if (err) return done(err);
    let pending = list.length;
    if (!pending) return done(null, results);
    list.forEach((file) => {
      file = path.resolve(dir, file);
      fs.stat(file, (err, stat) => {
        if (stat && stat.isDirectory()) {
          walk(file, (err, res) => {
            results = results.concat(res);
            if (!--pending) done(null, results);
          });
        } else {
          if (file.endsWith('.js') || file.endsWith('.jsx')) {
            results.push(file);
          }
          if (!--pending) done(null, results);
        }
      });
    });
  });
};

walk(path.join(__dirname, 'src'), (err, results) => {
  if (err) throw err;
  let count = 0;
  
  results.forEach(file => {
    let content = fs.readFileSync(file, 'utf8');
    let original = content;

    // First replace backtick instances
    content = content.replace(/`http:\/\/localhost:5001/g, "`${import.meta.env.VITE_API_URL || 'http://localhost:5001'}");
    content = content.replace(/`http:\/\/localhost:8000/g, "`${import.meta.env.VITE_AI_URL || 'http://localhost:8000'}");

    // Then replace double quote instances
    content = content.replace(/"http:\/\/localhost:5001([^"]*)"/g, '`${import.meta.env.VITE_API_URL || "http://localhost:5001"}$1`');
    content = content.replace(/"http:\/\/localhost:8000([^"]*)"/g, '`${import.meta.env.VITE_AI_URL || "http://localhost:8000"}$1`');
    
    // Then replace single quote instances
    content = content.replace(/'http:\/\/localhost:5001([^']*)'/g, '`${import.meta.env.VITE_API_URL || "http://localhost:5001"}$1`');
    content = content.replace(/'http:\/\/localhost:8000([^']*)'/g, '`${import.meta.env.VITE_AI_URL || "http://localhost:8000"}$1`');
    
    if (content !== original) {
      fs.writeFileSync(file, content, 'utf8');
      console.log(`Updated: ${file}`);
      count++;
    }
  });
  console.log(`Finished updating ${count} files.`);
});
