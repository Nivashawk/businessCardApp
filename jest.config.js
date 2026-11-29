module.exports = {
  preset: 'react-native',
  // the preset only transforms .js/.ts/.tsx; the app also uses .jsx
  transform: {
    '^.+\\.(js|jsx|ts|tsx)$': 'babel-jest',
  },
};
