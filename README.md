# Dylan & Jessica

Wedding website, June 9, 2027. Plain HTML, CSS and JavaScript, served by GitHub Pages from `main`.

- `index.html`: the whole site. Orange dashed boxes mark missing details; remove `show-placeholders` from `<body>` to hide them.
- `rsvps/`: the couple's private guest list. It asks for a passcode and exports a dinner list for the caterer.
- `rsvp-backend/`: saves the RSVPs. Runs on Netlify with one setting, `RSVP_PASSCODE`. Never commit the passcode.
- Bump the `?v=` number in `index.html` after changing a CSS, JS or image file.
