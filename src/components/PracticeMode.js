import React, { useState } from "react";
import { supabase } from "../supabaseClient";
import styles from "./SignUp.module.css";
import { notify } from "./toast";

const OPTIONS = [
  ["A", "option_a"],
  ["B", "option_b"],
  ["C", "option_c"],
  ["D", "option_d"],
];

const PracticeMode = ({ data, sheetName, onExit }) => {
  const [current, setCurrent] = useState(0);
  const [feedback, setFeedback] = useState({});
  const [checking, setChecking] = useState(false);
  const question = data[current];
  const currentFeedback = feedback[question.id];

  const select = async (letter) => {
    if (currentFeedback || checking) return;

    setChecking(true);
    try {
      const { data: result, error } = await supabase.rpc("check_answer", {
        p_question_id: question.id,
        p_selected: letter,
      });

      if (error) {
        console.error("check_answer RPC error:", error);
        notify("Could not check this answer. Please try again.", "error");
        return;
      }

      setFeedback((previous) => ({
        ...previous,
        [question.id]: {
          selected: letter,
          correct: result.is_correct,
          correctOption: result.correct_option,
        },
      }));
    } catch (error) {
      console.error("Error checking practice answer:", error);
      notify("Could not check this answer. Please try again.", "error");
    } finally {
      setChecking(false);
    }
  };

  const answeredCount = Object.keys(feedback).length;

  return (
    <section className={`${styles.formLogin} ${styles.testCard} ${styles.practiceCard}`}>
      <div className={styles.practiceHeader}>
        <div>
          <p className={styles.practiceEyebrow}>Practice mode</p>
          <h2>{sheetName}</h2>
        </div>
        <button type="button" className={styles.practiceExit} onClick={onExit}>
          Back to results
        </button>
      </div>

      <div className={styles.progress}>
        <span>Question {current + 1} of {data.length}</span>
        <span>{answeredCount} practiced</span>
      </div>

      <article className={styles.card}>
        <p>{question.prompt}</p>
        {OPTIONS.map(([letter, field]) => {
          const selected = currentFeedback?.selected === letter;
          const isCorrectOption = currentFeedback?.correctOption === letter;
          let optionClass = "";

          if (currentFeedback && isCorrectOption) {
            optionClass = styles.optionCorrect;
          } else if (currentFeedback && selected && !currentFeedback.correct) {
            optionClass = styles.optionWrong;
          }

          return (
            <div key={letter} className={optionClass}>
              <label>
                <input
                  type="radio"
                  name={`practice-${question.id}`}
                  value={letter}
                  checked={selected}
                  disabled={!!currentFeedback || checking}
                  onChange={() => select(letter)}
                />
                <span className={styles.optionText}>{question[field]}</span>
                {currentFeedback && isCorrectOption && (
                  <span className={`${styles.feedbackBadge} ${styles.badgeCorrect}`}>
                    Correct answer
                  </span>
                )}
                {currentFeedback && selected && !currentFeedback.correct && (
                  <span className={`${styles.feedbackBadge} ${styles.badgeWrong}`}>
                    Your answer
                  </span>
                )}
              </label>
            </div>
          );
        })}
        {currentFeedback && (
          <p className={currentFeedback.correct ? styles.practiceCorrect : styles.practiceWrong} role="status">
            {currentFeedback.correct ? "Correct!" : "Not quite. The correct answer is highlighted in green."}
          </p>
        )}
        {checking && <p className={styles.practiceChecking}>Checking answer...</p>}
      </article>

      <div className={styles.navRow}>
        <button
          type="button"
          className={styles.buttonSecondary}
          onClick={() => setCurrent((index) => index - 1)}
          disabled={current === 0 || checking}
        >
          ‹ Previous
        </button>
        <button
          type="button"
          className={styles.button}
          onClick={() => setCurrent((index) => index + 1)}
          disabled={current === data.length - 1 || checking}
        >
          Next ›
        </button>
      </div>

      <div className={styles.legend}>
        <span className={`${styles.paletteBtn} ${styles.correct}`}>1</span> Correct
        <span className={`${styles.paletteBtn} ${styles.wrong}`}>2</span> Wrong
        <span className={styles.paletteBtn}>3</span> Not answered
        <span className={`${styles.paletteBtn} ${styles.currentQ}`}>4</span> Current
      </div>
      <div className={styles.palette} aria-label="Practice question navigator">
        {data.map((item, index) => {
          const itemFeedback = feedback[item.id];
          const classes = [styles.paletteBtn];
          if (itemFeedback) {
            classes.push(itemFeedback.correct ? styles.correct : styles.wrong);
          }
          if (index === current) classes.push(styles.currentQ);

          return (
            <button
              type="button"
              key={item.id}
              className={classes.join(" ")}
              onClick={() => setCurrent(index)}
              disabled={checking}
              title={
                itemFeedback
                  ? itemFeedback.correct
                    ? "Correct"
                    : "Wrong"
                  : "Not answered"
              }
              aria-label={`Question ${index + 1}, ${
                itemFeedback
                  ? itemFeedback.correct
                    ? "correct"
                    : "wrong"
                  : "not answered"
              }`}
            >
              {index + 1}
            </button>
          );
        })}
      </div>
    </section>
  );
};

export default PracticeMode;
