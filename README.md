# Dylan & Jessica

Wedding website, June 9, 2027. Plain HTML, CSS and JavaScript, served by GitHub Pages from `main`.

- `index.html`: the whole site. Lines with `class="tbd"` are the playful "coming soon" notes: story, Airbnb address, shuttle, registry, menu, and contact. Replace each one when the real detail arrives.
- `rsvps/`: the couple's private guest list. It asks for a passcode and exports a dinner list for the caterer.
- `rsvp-backend/`: saves the RSVPs. Runs on Netlify with one setting, `RSVP_PASSCODE`. Never commit the passcode.
- Bump the `?v=` number in `index.html` after changing a CSS, JS or image file.

## Adding a dinner choice

The RSVP form asks only for allergies until the menu is decided. To ask for a dinner, paste this into `#guest-template` in `index.html`, above the allergies field, with the real options. The guest list and PDF add dinner counts on their own.

```html
<fieldset class="field">
  <legend>Dinner choice</legend>
  <label class="choice"><input type="radio" data-field="meal" value="Beef"> Beef</label>
  <label class="choice"><input type="radio" data-field="meal" value="Fish"> Fish</label>
  <label class="choice"><input type="radio" data-field="meal" value="Vegetarian"> Vegetarian</label>
</fieldset>
```
