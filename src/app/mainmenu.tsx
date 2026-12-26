import { View, Text, StyleSheet } from 'react-native';

export default function MainMenu() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>
        Welcome to Main Menu! 🚀
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#111827',
    justifyContent: 'center',
    alignItems: 'center',
  },
  title: {
    color: 'white',
    fontSize: 24,
    fontWeight: 'bold',
  },
});