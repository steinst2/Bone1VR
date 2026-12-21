// Class sync settings. Fill these in after creating the Firebase project (see FIREBASE-SETUP.md).
// These values are safe to publish: they identify the database, they don't unlock it.
// Leave db empty to use peer-to-peer sync instead.
window.BONE1VR_FIREBASE = {
  db: '',        // Realtime Database address, e.g. 'https://bone1vr-xxxx-default-rtdb.firebaseio.com'
  apiKey: '',    // Web API key from Project settings > General
  cls: 'anatomy' // name of your class in the database
};
