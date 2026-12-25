# العارف | Al-Aref 🧠

**Al-Aref** is an interactive Arabic quiz game designed to test your knowledge across different categories through an engaging and entertaining experience.

Built using **HTML, CSS, and Vanilla JavaScript**, the project provides a simple, responsive, and fully Arabic RTL interface without relying on external frameworks or libraries.

---

## Features

- **7 Quiz Categories:** Explore different topics and challenge your knowledge.
- **Interactive Questions:** 10 questions per game, each with 4 answer choices.
- **Time Challenge:** 30 seconds available for each question.
- **Automatic Progression:** Questions are automatically skipped when time runs out.
- **Final Results:** View your score, percentage, correct answers, incorrect answers, and skipped questions.
- **Answer Review:** Review your answers alongside the correct ones after completing the quiz.
- **Random Challenge:** Play a random quiz with questions selected from different categories.
- **Best Score Tracking:** Save your highest score using browser Local Storage.
- **Responsive Design:** Works on desktop, tablets, and mobile devices.
- **Arabic RTL Interface:** Designed specifically for Arabic-speaking users.

---

## Technologies Used

| Technology | Purpose |
|---|---|
| HTML5 | Website structure |
| CSS3 | Styling, animations, and responsive design |
| JavaScript | Game logic and interactivity |
| Local Storage | Saving player progress and best scores |

---

## Project Structure

```text
Al-Aref/
│
├── index.html
├── categories.html
├── quiz.html
├── result.html
├── about.html
│
├── css/
│   └── style.css
│
├── js/
│   ├── questions.js
│   └── script.js
│
└── assets/
    ├── fonts/
    └── img/
```

---

## How to Run

1. Clone or download the repository.
2. Open the project folder.
3. Open `index.html` in your browser.
4. Choose your favorite category and start playing!

**No installation, server, or external libraries required.**

---

## Data Storage

The game uses browser `localStorage` to save:

- Selected category.
- Latest game results.
- Highest score.

Your saved data remains available in the same browser unless browser storage is cleared.

---

## Customization

You can add new categories and questions by editing:

`js/questions.js`

Follow the existing data structure to add categories and their corresponding questions.

---

## Developers

**Salem Omran** – Backend Logic & JavaScript Development

**Mohamed Osama** – Frontend Development & UI Design

---

## License

This project was developed for educational purposes.