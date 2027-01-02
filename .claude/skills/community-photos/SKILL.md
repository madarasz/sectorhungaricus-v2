---
name: community-photos
description: Replace the Games Workshop store photos of a Kill Team with photos that community members made of their own painted miniatures - remove the background, crop, match brightness and colours, make the leader photo, the 2x2 montage and the sticker cutout for the Home page, and credit the artist (name and optional portfolio link). Use this skill whenever the user gives miniature photos for a team, names an artist or painter for team images, or says things like "add the community photos", "here are the pictures for Nemesis Claw by Mordaen", "make a montage / cutout of these models", "use this model on the home page" or "credit the painter".
---

# Community photos of a Kill Team

Input: photos of painted miniatures of one team, and the name of the artist. Output:

| File in `public/uploads/` | Content | Where the site shows it |
|---|---|---|
| `killteam-<slug>-leader.jpg` | Full model of the team leader on white | `image`: team card and first image of the team details |
| `killteam-<slug>-montage.jpg` | 2x2 close-ups of four other models, or two close-ups above one team photo (the two lower tiles merged) | `second_image`: second image of the team details |
| `cutout-<slug>.webp` | Leader as a paper sticker, transparent background | Banners of the Home page |

`scripts/process-photos.ts` makes the files from a recipe (JSON). You decide which photo goes where, set the crops, and check the result by eye.

## Step 1: Get the input

You need the team, the artist name and the photos. The portfolio URL is optional. If the team, the artist name or the photos are missing, ask. If the user gave no portfolio URL, continue without it and say so in the report. Never guess a URL.

The photos must be files. Images that the user puts in the chat are also saved on disk: use the paths in the message. Copy the photos to a new folder in the scratchpad. Do not put the original photos in the repository.

`sharp` cannot read HEIC files of iPhones. Convert them first: `sips -s format png photo.heic --out photo.png`.

Use only photos that the artist sent for the site. If the source of a photo is not clear (for example a store photo or a picture from a website), ask the user.

## Step 2: Choose the photos

Look at each photo with Read.

- **Leader**: the operative with the leader role in the team rules (for example the Visionary in Nemesis Claw). It is often the most decorated model. If you are not sure, ask the user.
- **Montage**: four different models, not the leader. Prefer front views, sharp faces, and different poses and weapons. Do not use a view from behind if there are four others.
- **Team photo**: if one photo shows the full team, or two or more models together, suggest to merge the two lower tiles of the 2x2 pattern for it. Give three tiles: two close-ups, then the team photo. The last tile fills the full lower row. A team photo in a single tile makes the models too small.
  - The leader can be in the team photo. For the close-ups, use the sharpest photos of single models.
  - With four or more models, or models in two rows, make the lower row taller with `lower_row` (0.6 is a good start).
- If there are not sufficient photos for one of these layouts, make only the leader image and keep the `second_image` field empty. Do not mix community photos with store photos: the credit is for both images.

## Step 3: Write the recipe

Save `recipe.json` next to the photos. Paths are relative to the recipe.

```json
{
  "slug": "nemesis-claw",
  "leader": { "src": "1.webp" },
  "cutout": true,
  "tiles": [
    { "src": "4.webp", "x": 0.49, "y": 0.385, "width": 0.95, "holes": [[0.1, 0.08, 0.36, 0.3]] },
    { "src": "2.webp", "x": 0.37, "y": 0.27, "width": 0.56, "holes": [[0.4, 0.19, 0.45, 0.25]] },
    { "src": "3.webp", "x": 0.52, "y": 0.37, "width": 0.78, "saturation": 0.9 },
    { "src": "6.webp", "x": 0.52, "y": 0.33, "width": 0.9 }
  ]
}
```

For a montage with a team photo, give three tiles and, if necessary, `lower_row`:

```json
{
  "slug": "murderwing",
  "lower_row": 0.6,
  "tiles": [
    { "src": "3.webp", "x": 0.47, "y": 0.4, "width": 0.8 },
    { "src": "4.webp", "x": 0.51, "y": 0.35, "width": 0.78 },
    { "src": "1.webp", "x": 0.51, "y": 0.49, "width": 1.26 }
  ]
}
```

All positions are parts of the photo, from 0 (left, top) to 1 (right, bottom).

| Field | Use |
|---|---|
| `x`, `y`, `width` (tiles) | Centre and width of the close-up. The height follows (about 0.83 × the width in pixels, or 0.4 × for the merged tile of a three-tile montage; with `lower_row` 0.6: 0.66 × and 0.49 ×). For a close-up, show the head, the chest and the weapon, with the face in the upper half. Cut the legs and the base. For a team photo, show all models in full, with their bases. `width` can be more than 1: the rest of the tile is white. |
| `lower_row` (recipe) | Only with three tiles: part of the montage height for the merged lower row, 0.4 to 0.7. Default 0.5 (equal rows). |
| `holes` | Areas `[left, top, right, bottom]` where background is visible through the model, for example inside a ring or between an arm and the body. The script makes light grey pixels there transparent. Keep the areas small, away from skulls and white armour. |
| `brightness`, `saturation` | Correction after the automatic adjustment, 1 = no change. Stay between 0.85 and 1.15. |
| `white_balance: false` | For a photo with a coloured background. |
| `mask` | Your own mask file (white = model), if the automatic mask is wrong. |

`leader` and `tiles` are both optional, so you can make one image again without the other.

## Step 4: Run and check

Run from the root of the repository. The script replaces files with the same name. If `public/uploads/cutout-<slug>.webp` already exists (for example from a different artist), copy it to the scratchpad before the run. After the run, rename the new cutout to `cutout-<slug>-<artist>.webp` and put the old file back.

```bash
npx tsx .claude/skills/community-photos/scripts/process-photos.ts <scratchpad>/<folder>/recipe.json
```

The script removes the background with Apple Vision (macOS 14 or later with the Xcode command line tools, offline). On other systems, give a `mask` for each photo. Then it uses the background of the photo as the reference for white, sets the brightness to the level of the store photos, sharpens and crops. The masks are in `<slug>-work/` next to the recipe.

Open each output with Read. For the cutout, put it on a colour first: `magick cutout.webp -background '#C4161C' -alpha remove check.png`. Check:

- **Mask**: no weapon tip, antenna or hair is missing, and no grey background is left in gaps. Fix with `holes` or `mask`.
- **Leader**: the full model is visible and the base is at the lower edge.
- **Montage**: each face is clear, the close-ups have a similar size, and no important part is cut off. In a team photo, all models are complete and as large as possible.
- **Colours**: the tiles and the leader look like one set. White is neutral, blacks have detail, and reds and blues do not glow. The paint colours must stay true to the artist's work: adjust light, do not repaint.

Change the recipe and run again until all points are correct. Two or three runs are normal.

## Step 5: Update the content

1. **Artist**: look in `content/artists/` for an entry with this name. If there is none, create `content/artists/<name-slug>.md`. `gallery` is not necessary for a photo credit.

   ```yaml
   ---
   name: Mordaen
   portfolio: https://www.instagram.com/example   # leave out the line if there is no URL
   does_commission: false
   ---
   ```

2. **Team**: in `content/killteams/<slug>.en.md` only (the Hungarian page reads these fields from there):

   ```yaml
   image: /uploads/killteam-<slug>-leader.jpg
   second_image: /uploads/killteam-<slug>-montage.jpg
   image_artist: <file name of the artist without .md>
   ```

   The credit appears below the images. An unknown artist fails the build.

3. **Home page** (only if the user wants the model there): in `content/pages/welcome-to-sector-hungaricus.en.md` **and** `.hu.md`, replace one image of a `banner_block`. Prefer to replace a store photo.

   ```yaml
   - image: /uploads/cutout-<slug>.webp
     artist: <file name of the artist without .md>
   ```

   The credit shows below the base on hover, tap or focus (text: `image_credit` in `content/settings/`). The build finds the centre of the base and the size of the image. Small screens show only the first two to four images.

   If `cutout-<slug>.webp` is already on the Home page, the new file replaces it there: add the `artist` line in both languages.

4. If `TEAM_SPIN_ZOOM_CLASS_NAMES` in `src/components/content-blocks/kill-team-chooser/TeamImage.tsx` has a line for the team, remove it. It is only for the 360° store photos.

5. Run `npm run process-images`. It makes the size variants that the pages load (not in git).

## Step 6: Finish

- Look at `/en/kill-team/choose-a-team/?team=<slug>`, and at the Home page if you changed it, on desktop and phone width. Use the dev server on port 3000 if it runs.
- Run `git diff --stat` and make sure that only the files of this team, the artist and the Home page changed. Do not commit.
- Show the user the images. Report which model is the leader, which photos you did not use, and if the portfolio URL is missing.
