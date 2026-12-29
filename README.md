# MONU AI

A minimal Flutter personal voice assistant.

## MVP features
- Bangla speech input using device speech recognition
- AI chat through the OpenAI API
- Text-to-speech responses
- Minimal chat interface
- API key stored in local app preferences

## First use
1. Install the Android APK.
2. Open MONU AI and tap Settings.
3. Add an OpenAI API key.
4. Allow microphone permission and speak.

## Build APK
GitHub Actions builds the APK on every push to main. You can also run **Actions → Build MONU AI APK → Run workflow** and download the artifact after the workflow completes.

## Note
An OpenAI API key and internet connection are required for AI answers. API usage may incur charges. This first version stores the key locally on the device and does not use a separate secure backend.
