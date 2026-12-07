import React from "react";
import { Link } from "react-router-dom";
import logo from "../img/logo.svg";
import styles from "./Landing.module.css";

const Landing = () => {
  return (
    <div className={styles.container}>
      {/* Navigation */}
      <nav className={styles.nav}>
        <div className={styles.navContent}>
          <img src={logo} alt="ExamBuddy" className={styles.navLogo} />
          <div className={styles.navLinks}>
            <Link to="/login" className={styles.loginBtn}>
              Sign In
            </Link>
            <Link to="/signup" className={styles.signupBtn}>
              Get Started
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className={styles.hero}>
        <div className={styles.heroContent}>
          <div className={styles.heroText}>
            <h1>Learn Smarter, Quiz Faster</h1>
            <p>Master any subject with interactive quizzes. Track your progress, identify weak areas, and ace every test.</p>
            <div className={styles.heroCTA}>
              <Link to="/signup" className={styles.ctaPrimary}>
                Start Learning Free
              </Link>
              <Link to="/login" className={styles.ctaSecondary}>
                Sign In →
              </Link>
            </div>
          </div>
          <div className={styles.heroIllustration}>
            <div className={styles.illustrationBox}>
              <img src={logo} alt="ExamBuddy" />
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className={styles.features}>
        <div className={styles.sectionHeader}>
          <h2>Powerful Learning Tools</h2>
          <p>Everything you need to study effectively</p>
        </div>
        <div className={styles.featureGrid}>
          {[
            {
              icon: "📚",
              title: "Organized Modules",
              description: "Study material organized by topics and subjects for focused learning",
            },
            {
              icon: "⚡",
              title: "Instant Feedback",
              description: "Get immediate feedback on your answers to learn from mistakes right away",
            },
            {
              icon: "📊",
              title: "Track Progress",
              description: "Monitor your scores across attempts and identify areas for improvement",
            },
            {
              icon: "🎯",
              title: "Smart Practice",
              description: "Practice unlimited quizzes with detailed performance analytics",
            },
            {
              icon: "🌙",
              title: "Dark Mode",
              description: "Study comfortably day or night with light and dark theme options",
            },
            {
              icon: "📱",
              title: "Mobile Ready",
              description: "Study anywhere with a fully responsive design that works on all devices",
            },
          ].map((feature, idx) => (
            <div key={idx} className={styles.featureCard}>
              <div className={styles.featureIcon}>{feature.icon}</div>
              <h3>{feature.title}</h3>
              <p>{feature.description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Stats Section */}
      <section className={styles.stats}>
        <div className={styles.statItem}>
          <h3>1000+</h3>
          <p>Questions Available</p>
        </div>
        <div className={styles.statItem}>
          <h3>15+</h3>
          <p>Topics to Master</p>
        </div>
        <div className={styles.statItem}>
          <h3>100%</h3>
          <p>Free Forever</p>
        </div>
      </section>

      {/* CTA Section */}
      <section className={styles.ctaSection}>
        <h2>Ready to Start Learning?</h2>
        <p>Join now and begin your learning journey with ExamBuddy</p>
        <Link to="/signup" className={styles.ctaPrimary}>
          Create Free Account
        </Link>
      </section>

      {/* Footer */}
      <footer className={styles.footer}>
        <p>&copy; 2024 ExamBuddy. Learn Better, Score Higher.</p>
      </footer>
    </div>
  );
};

export default Landing;
