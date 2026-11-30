## Bring Bird Back - Firefox Extension

This Firefox extension replaces the new "X" logo on x.com (formerly Twitter) with a custom bird icon. The extension works by detecting the SVG logo element on the website and dynamically replacing it with a custom image.

<img width="697" alt="Screenshot 2024-09-13 at 13 22 42" src="https://github.com/user-attachments/assets/7f165ed3-5a65-45d2-829a-aed4db11536c">

## Development

```bash
npm install
npm start      # launch Firefox with the extension loaded, opened on x.com
npm run lint   # run web-ext lint
npm run build  # package into web-ext-artifacts/
```
