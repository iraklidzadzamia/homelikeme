# Project workflow

## Production deployment

- The production/deployment branch for this project is `main`.
- When the user asks to `push`, first verify and commit the requested changes, then run `git push origin main` so Vercel can deploy them to `https://homelikeme.vercel.app`.
- Do not push calculator/site updates to `master`; it is an older branch and is not the working deployment branch for this project.
- After pushing, wait for the deployment and verify the updated production site before reporting completion.
