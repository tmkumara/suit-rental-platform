import { createApiClient } from "@suit-rental/api-client";
import { useState } from "react";
import {
  Button,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from "react-native";

const api = createApiClient(
  process.env.EXPO_PUBLIC_API_URL ?? "http://localhost:8085",
);
const screens = ["Home", "Service"] as const;
type Screen = (typeof screens)[number];

export function App() {
  const [screen, setScreen] = useState<Screen>("Home");
  const [status, setStatus] = useState("Ready to check");
  const [checking, setChecking] = useState(false);

  async function checkService() {
    setChecking(true);
    setStatus("Checking API…");
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);
    try {
      await api.health(controller.signal);
      setStatus("API reachable");
    } catch {
      setStatus("API unavailable");
    } finally {
      clearTimeout(timeout);
      setChecking(false);
    }
  }

  return (
    <ScrollView contentContainerStyle={styles.screen}>
      <StatusBar barStyle="dark-content" />
      <View style={styles.navigation}>
        {screens.map((item) => (
          <Button
            key={item}
            title={item}
            onPress={() => setScreen(item)}
            disabled={screen === item}
          />
        ))}
      </View>
      <Text accessibilityRole="header" style={styles.heading}>
        {screen === "Home" ? "Suit Rental Staff" : "API status"}
      </Text>
      {screen === "Home" ? (
        <Text style={styles.description}>Staff tools will appear here.</Text>
      ) : (
        <>
          <Text accessibilityLiveRegion="polite" style={styles.description}>
            {status}
          </Text>
          <Button
            title="Check API"
            onPress={() => void checkService()}
            disabled={checking}
          />
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flexGrow: 1,
    paddingTop: 72,
    paddingHorizontal: 24,
    backgroundColor: "#f5f5f4",
  },
  navigation: { flexDirection: "row", gap: 16, marginBottom: 32 },
  heading: { color: "#1c1917", fontSize: 34, fontWeight: "600" },
  description: { color: "#44403c", fontSize: 16, marginVertical: 16 },
});
