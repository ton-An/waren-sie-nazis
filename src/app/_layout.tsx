import { Stack } from "expo-router";
import { useFonts } from "expo-font";
import * as SplashScreen from "expo-splash-screen";
import { Provider } from "react-redux";

import { store } from "@/store";

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [loaded] = useFonts({
    LibreBaskerville: require("../../assets/fonts/LibreBaskerville-VariableFont_wght.ttf"),
  });

  if (!loaded) {
    return null;
  }

  SplashScreen.hide();

  return (
    <Provider store={store}>
      <Stack screenOptions={{ headerShown: false }} />
    </Provider>
  );
}
