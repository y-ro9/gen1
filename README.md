# AI Character Consistency Generator

A powerful web application that allows you to generate images of the same character in various scenarios using AI.

## Features
- **Character Consistency**: Upload one reference image and keep the same face/style across all generations.
- **Single Mode**: Generate one image at a time.
- **Batch Mode**: Generate multiple images from a list of prompts.
- **Modern UI**: Dark mode, responsive design, and smooth animations.

## Deployment Steps

1. **Clone the repository** to your GitHub account.
2. **Get a Replicate API Token**:
   - Go to [replicate.com](https://replicate.com)
   - Create an account and get your API token from the dashboard.
3. **Deploy to Vercel**:
   - Connect your GitHub repository to Vercel.
   - In the "Environment Variables" section, add:
     - `REPLICATE_API_TOKEN`: Your actual Replicate API token.
4. **Build & Launch**: Vercel will automatically detect the settings and deploy the app.

## Tech Stack
- Frontend: React, Vite, Tailwind CSS, Framer Motion, Lucide Icons.
- Backend: Vercel Serverless Functions (Node.js).
- AI Model: PhotoMaker on Replicate.
