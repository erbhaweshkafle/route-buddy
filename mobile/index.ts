// Gesture handler must be imported at the very top of the entry file
// so its native module is initialized before anything else renders.
import 'react-native-gesture-handler';
import { registerRootComponent } from 'expo';

import App from './App';

registerRootComponent(App);
