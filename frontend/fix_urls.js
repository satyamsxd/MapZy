import fs from 'fs';
import path from 'path';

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

walk('./src', (err, results) => {
  if (err) throw err;
  
  results.forEach(file => {
    let content = fs.readFileSync(file, 'utf8');
    let original = content;

    // Pattern for strict string matching (adds the environment variable concatenation)
    content = content.replace(/"http:\/\/localhost:5001\//g, '(import.meta.env.VITE_API_URL || "http://localhost:5001") + "/');
    content = content.replace(/'http:\/\/localhost:5001\//g, "(import.meta.env.VITE_API_URL || 'http://localhost:5001') + '/");
    
    content = content.replace(/"http:\/\/localhost:8000\//g, '(import.meta.env.VITE_AI_URL || "http://localhost:8000") + "/');
    content = content.replace(/'http:\/\/localhost:8000\//g, "(import.meta.env.VITE_AI_URL || 'http://localhost:8000') + '/");
    
    // Pattern for exact match without trailing slash (like Socket.IO connection)
    content = content.replace(/"http:\/\/localhost:5001"/g, '(import.meta.env.VITE_API_URL || "http://localhost:5001")');
    content = content.replace(/'http:\/\/localhost:5001'/g, "(import.meta.env.VITE_API_URL || 'http://localhost:5001')");

    // Pattern for template literals `http://localhost:5001${foo}` 
    content = content.replace(/http:\/\/localhost:5001/g, "${import.meta.env.VITE_API_URL || 'http://localhost:5001'}");
    
    // Cleanup double interpolation caused by replace order issue e.g., `${${import...}}`
    content = content.replace(/\$\{\$\{import\.meta\.env\.VITE_API_URL \|\| 'http:\/\/localhost:5001'\}\}/g, "${import.meta.env.VITE_API_URL || 'http://localhost:5001'}");
    
    // Also fix the first replacements since they now have template literal replacements inside them as well...
    // Let's just do a simpler strategy: re-read original and do a smarter single pass.
  });
});
