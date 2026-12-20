module.exports = {
  content: ["./index.html", "./js/**/*.js", "./tools/build.js"],
  theme: {
    extend: {
      colors: {
        warmwhite: "#FAFBF7", forest: "#14452F", "forest-deep": "#0D3121", emeraldEco: "#1E7A4C",
        sage: "#EAF4EE", amberEco: "#D97706", ink: "#112119", slateEco: "#475569", borderEco: "#DCE5DF",
      },
      fontFamily: { display: ['"Plus Jakarta Sans"', "sans-serif"], sans: ["Inter", "sans-serif"] },
      boxShadow: { soft: "0 10px 30px -12px rgba(20, 69, 47, 0.12)", card: "0 2px 10px -3px rgba(17, 33, 25, 0.06)" },
    },
  },
  plugins: [],
};
