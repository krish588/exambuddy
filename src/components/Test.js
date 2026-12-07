import "react-toastify/dist/ReactToastify.css";
import styles from "./SignUp.module.css";
import { ToastContainer } from "react-toastify";
import { useLocation, useNavigate } from "react-router-dom";
import React, { useEffect, useState } from "react";
import { supabase } from "../supabaseClient";
import { ATTEMPTS_UPDATED } from "../quizApi";
import { notify } from "./toast";
import PracticeMode from "./PracticeMode";

const OPTIONS = [
  ["A", "option_a"],
  ["B", "option_b"],
  ["C", "option_c"],
  ["D", "option_d"],
];

const Test = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { moduleId, sheetName, data } = location.state || {};
  const [answers, setAnswers] = useState({}); // question id -> "A".."D"
  const [feedbackStatus, setFeedbackStatus] = useState({}); // question id -> { correct: true/false, locked: true }
  const [current, setCurrent] = useState(0);
  const [result, setResult] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [showPalette, setShowPalette] = useState(false); // collapsible on phones
  const [practiceMode, setPracticeMode] = useState(false);

  // Flag for the side panel: leaving now would lose unsubmitted answers.
  const inProgress = Object.keys(answers).length > 0 && !result;
  useEffect(() => {
    if (inProgress) document.body.dataset.testInProgress = "1";
    else delete document.body.dataset.testInProgress;
    return () => {
      delete document.body.dataset.testInProgress;
    };
  }, [inProgress]);

  if (!data || data.length === 0) return <p>No data to display.</p>;

  if (result && practiceMode) {
    return (
      <div className={styles.container}>
        <PracticeMode
          data={data}
          sheetName={sheetName}
          onExit={() => setPracticeMode(false)}
        />
        <ToastContainer />
      </div>
    );
  }

  const total = data.length;
  const question = data[current];
  const answeredCount = Object.keys(answers).length;
  const isLast = current === total - 1;

  const select = async (letter) => {
    // If already locked, don't allow changing
    if (feedbackStatus[question.id]?.locked) return;

    // Set the answer immediately
    setAnswers((prev) => ({ ...prev, [question.id]: letter }));

    // Check if correct via RPC and lock it
    try {
      const { data: result, error } = await supabase.rpc("check_answer", {
        p_question_id: question.id,
        p_selected: letter,
      });

      if (error) {
        console.error("check_answer RPC error:", error);
        notify("Error checking answer. Make sure admin.sql has been run in Supabase.", "error");
        return;
      }

      if (result) {
        setFeedbackStatus((prev) => ({
          ...prev,
          [question.id]: {
            correct: result.is_correct,
            correctOption: result.correct_option,
            locked: true,
          },
        }));
      }
    } catch (err) {
      console.error("Error in select:", err);
    }
  };

  const clearAnswer = () => {
    // Can only clear if not locked
    if (feedbackStatus[question.id]?.locked) return;
    setAnswers((prev) => {
      const next = { ...prev };
      delete next[question.id];
      return next;
    });
  };

  const goTo = (index) => {
    setCurrent(index);
    setShowPalette(false);
  };

  // Scoring happens in the database (submit_attempt) so answers never reach the browser.
  const submit = async () => {
    const unanswered = total - answeredCount;
    if (
      unanswered > 0 &&
      !window.confirm(`${unanswered} question(s) are unanswered. Submit anyway?`)
    ) {
      return;
    }
    setSubmitting(true);
    const { data: rows, error } = await supabase.rpc("submit_attempt", {
      p_module_id: moduleId,
      p_answers: answers,
    });
    setSubmitting(false);
    if (error) {
      notify("Could not submit your answers", "error");
      return;
    }
    setResult(rows[0]);
    window.dispatchEvent(new Event(ATTEMPTS_UPDATED)); // refresh scores in the side panel
  };

  const palette = (
    <div className={styles.palette} aria-label="Question navigator">
      {data.map((q, i) => {
        const classes = [styles.paletteBtn];
        const feedback = feedbackStatus[q.id];
        if (feedback?.locked) {
          classes.push(feedback.correct ? styles.correct : styles.wrong);
        } else if (answers[q.id]) {
          classes.push(styles.answered);
        }
        if (i === current) classes.push(styles.currentQ);
        return (
          <button
            type="button"
            key={q.id}
            className={classes.join(" ")}
            onClick={() => goTo(i)}
            title={
              feedback?.locked
                ? feedback.correct
                  ? "Correct"
                  : "Wrong"
                : answers[q.id]
                ? "Answered"
                : "Not answered"
            }
            aria-label={`Question ${i + 1}, ${
              feedback?.locked ? (feedback.correct ? "correct" : "wrong") : answers[q.id] ? "answered" : "not answered"
            }`}
          >
            {i + 1}
          </button>
        );
      })}
    </div>
  );

  return (
    <div className={styles.container}>
      <form
        className={`${styles.formLogin} ${styles.testCard}`}
        autoComplete="off"
        onSubmit={(e) => e.preventDefault()}
      >
        <h2>{sheetName}</h2>

        {result && (
          <div className={styles.scoreBox} id="score">
            <p>
              Your final score is {result.score} / {result.total}.
            </p>
            <button
              type="button"
              onClick={() => setPracticeMode(true)}
              className={styles.button}
            >
              Practice mode
            </button>
            <button
              type="button"
              onClick={() => navigate("/modules")}
              className={styles.button}
            >
              Back to modules
            </button>
            <button
              type="button"
              onClick={() => navigate("/history")}
              className={styles.buttonSecondary}
            >
              View my scores
            </button>
          </div>
        )}

        <div className={styles.progress}>
          <span>
            Question {current + 1} of {total}
          </span>
          <span>
            {answeredCount} answered / {total - answeredCount} left
          </span>
        </div>

        <div className={styles.card}>
          <p>{question.prompt}</p>
          {OPTIONS.map(([letter, field]) => {
            const isSelected = answers[question.id] === letter;
            const isLocked = feedbackStatus[question.id]?.locked;
            const isCorrect = feedbackStatus[question.id]?.correct;
            const correctOption = feedbackStatus[question.id]?.correctOption;
            const isCorrectAnswer = letter === correctOption;

            let optionClasses = "radio";
            if (isLocked && isSelected && isCorrect) {
              optionClasses = `${optionClasses} ${styles.optionCorrect}`;
            } else if (isLocked && isSelected && !isCorrect) {
              optionClasses = `${optionClasses} ${styles.optionWrong}`;
            } else if (isLocked && !isSelected && isCorrectAnswer) {
              optionClasses = `${optionClasses} ${styles.optionHint}`;
            }

            return (
              <div key={letter} className={optionClasses}>
                <label>
                  <input
                    type="radio"
                    name={`q-${question.id}`}
                    value={letter}
                    checked={isSelected}
                    disabled={!!result || isLocked}
                    onChange={() => select(letter)}
                  />
                  <span className={styles.optionText}>{question[field]}</span>
                  {isSelected && isLocked && (
                    <span className={`${styles.feedbackBadge} ${isCorrect ? styles.badgeCorrect : styles.badgeWrong}`}>
                      {isCorrect ? "Correct" : "Wrong"}
                    </span>
                  )}
                  {!isSelected && isLocked && isCorrectAnswer && !isCorrect && (
                    <span className={`${styles.feedbackBadge} ${styles.badgeHint}`}>
                      Correct answer
                    </span>
                  )}
                </label>
              </div>
            );
          })}
          {answers[question.id] && !result && !feedbackStatus[question.id]?.locked && (
            <button type="button" className={styles.linkBtn} onClick={clearAnswer}>
              Clear answer
            </button>
          )}
        </div>

        <div className={styles.navRow}>
          <button
            type="button"
            className={styles.buttonSecondary}
            onClick={() => goTo(current - 1)}
            disabled={current === 0}
          >
            ‹ Previous
          </button>
          {!isLast && (
            <button
              type="button"
              className={styles.button}
              onClick={() => goTo(current + 1)}
            >
              Next ›
            </button>
          )}
          {isLast && !result && (
            <button
              type="button"
              className={styles.button}
              onClick={submit}
              disabled={submitting}
            >
              {submitting ? "Submitting..." : "Submit"}
            </button>
          )}
        </div>

        <button
          type="button"
          className={`${styles.linkBtn} ${styles.paletteToggle}`}
          onClick={() => setShowPalette((s) => !s)}
        >
          {showPalette ? "Hide" : "Show"} all questions
        </button>
        <div className={showPalette ? styles.paletteWrap : styles.paletteWrapDesktop}>
          <div className={styles.legend}>
            <span className={`${styles.paletteBtn} ${styles.correct}`}>1</span> Correct
            <span className={`${styles.paletteBtn} ${styles.wrong}`}>2</span> Wrong
            <span className={styles.paletteBtn}>3</span> Not answered
            <span className={`${styles.paletteBtn} ${styles.currentQ}`}>4</span> Current
          </div>
          {palette}
        </div>
      </form>
      <ToastContainer />
    </div>
  );
};

// Re-mount per navigation so picking another module from the side panel starts fresh.
const TestRoute = () => {
  const location = useLocation();
  return <Test key={location.key} />;
};

export default TestRoute;
