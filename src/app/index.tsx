import { View, Text, Pressable, StyleSheet } from 'react-native';
import { router } from 'expo-router';

export default function HomeScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Home Screen</Text>

      <Pressable
        style={styles.button}
        onPress={() => router.push('/mainmenu')}
      >
        <Text style={styles.buttonText}>
          Open Main Menu
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#101827',
  },
  title: {
    color: 'white',
    fontSize: 28,
    marginBottom: 25,
  },
  button: {
    backgroundColor: '#38bdf8',
    padding: 16,
    borderRadius: 12,
  },
  buttonText: {
    color: '#101827',
    fontWeight: 'bold',
  },
});