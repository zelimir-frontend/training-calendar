# Workout Calendar

Create a new project with Supabase Database.
Build a clean, functional React MVP web application named "Training Calendar" for personal workout tracking, connected to Supabase for authentication and database persistence.

Purpose and Target Users:
- The app helps individual users log workouts, review saved workout sessions, inspect full details of any selected workout, and manage their account
- All user interface text must be in English

Design and UI Style:
- Modern minimalist dark theme UI with clean typography, clear spacing, and subtitle, short, smooth micro-animations (avoiding heavy or excessive animations)
- Use Bootstrap cleanly where appropriate—such as a Bootstrap spinner icon while data is loading from Supabase—without causing style conflicts

Navigation and Pages (3 clear pages with persistent navigation):
1. Overview (Home page): Brief app summary, basic workout stats (total workouts, total duration, most recent session), and quick navigation buttons
2. Log Workout: A clear form to create a new workout session (workout title/focus, date, duration in minutes, workout type/category, notes, and one or more exercises with exercise name, sets, reps, and weight) saved to Supabase
3. Workouts: Displays saved workouts from Supabase. Clicking any workout opens a full detail view showing all details of that selected workout (including all logged exercises, sets, reps, weights, duration, date, category, and notes), plus an option to delete a workout
4. Account: Supports user sign up (registration), sign in (login), sign out (logout), and an account deletion option (with confirmation) that deletes the user's application workout/exercise records and account data in the app and signs the user out

Database and Auth Requirements (Supabase):
- Use Supabase Auth for sign up, login, and logout
- Store workouts and related workout exercises in Supabase tables linked to the authenticated user (user_id), with Row Level Security (RLS) so users only access their own data
- Include proper loading states (with Bootstrap spinner), empty states, form validation, and error handling with no console errors
- Keep the MVP focused, reliable, and easy to extend

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/decd4a21-3b65-4839-841d-b11535aac48e).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
