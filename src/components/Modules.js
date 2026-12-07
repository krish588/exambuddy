import React, { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import "react-toastify/dist/ReactToastify.css";
import styles from "./Modules.module.css";
import { ToastContainer } from "react-toastify";
import { notify } from "./toast";
import logo from "../img/logo.svg";
import {
  MODULES_UPDATED,
  SUBSCRIPTIONS_UPDATED,
  fetchAllQuestions,
  fetchModules,
  fetchSubscribedIds,
  subscribeToModule,
} from "../quizApi";

// Home page: modules the user has not subscribed to yet. Subscribed ones live in the side panel.
const Modules = () => {
  const navigate = useNavigate();
  const [modules, setModules] = useState([]);
  const [subscribed, setSubscribed] = useState(new Set());
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [cart, setCart] = useState(new Set());
  const [cartOpen, setCartOpen] = useState(false);
  const [checkingOut, setCheckingOut] = useState(false);

  const loadSubscriptions = useCallback(async () => {
    try {
      const ids = await fetchSubscribedIds();
      setSubscribed(ids);
      setCart((previous) => new Set([...previous].filter((id) => !ids.has(id))));
    } catch (e) {
      notify("Could not load your subscriptions", "error");
    }
  }, []);

  const loadModules = useCallback(async () => {
    try {
      setModules(await fetchModules());
    } catch (e) {
      notify("Could not load modules", "error");
    }
  }, []);

  useEffect(() => {
    (async () => {
      await Promise.all([loadModules(), loadSubscriptions()]);
      setLoading(false);
    })();
  }, [loadModules, loadSubscriptions]);

  // Unsubscribing from the side panel (or an admin editing modules) refreshes this list.
  useEffect(() => {
    window.addEventListener(SUBSCRIPTIONS_UPDATED, loadSubscriptions);
    window.addEventListener(MODULES_UPDATED, loadModules);
    return () => {
      window.removeEventListener(SUBSCRIPTIONS_UPDATED, loadSubscriptions);
      window.removeEventListener(MODULES_UPDATED, loadModules);
    };
  }, [loadSubscriptions, loadModules]);

  const toggleCart = (moduleId) => {
    setCart((previous) => {
      const next = new Set(previous);
      if (next.has(moduleId)) next.delete(moduleId);
      else next.add(moduleId);
      return next;
    });
  };

  const checkout = async () => {
    const moduleIds = Array.from(cart);
    if (moduleIds.length === 0 || checkingOut) return;

    setCheckingOut(true);
    try {
      for (const moduleId of moduleIds) {
        await subscribeToModule(moduleId);
      }
      setSubscribed((previous) => new Set([...previous, ...moduleIds]));
      setCart(new Set());
      setCartOpen(false);
      notify(
        `Demo purchase complete. ${moduleIds.length} module${moduleIds.length === 1 ? "" : "s"} added to My modules. No payment was collected.`,
        "success"
      );
    } catch (e) {
      notify("Checkout was incomplete. Your cart is unchanged; retry to finish.", "error");
    } finally {
      setCheckingOut(false);
    }
  };

  const cartModules = modules.filter((module) => cart.has(module.id));
  const cartTotal = cartModules.length * 10;

  const startTest = async (module) => {
    setBusyId(module.id);
    try {
      const data = await fetchAllQuestions(module.id);
      navigate("/test", {
        state: { moduleId: module.id, sheetName: module.title, data },
      });
    } catch (e) {
      notify("Could not load questions", "error");
      setBusyId(null);
    }
  };

  return (
    <div className={styles.container}>
      <header className={styles.header}>
        <div className={styles.brand}>
          <img src={logo} alt="" />
          <span>ExamBuddy</span>
        </div>
        <div className={styles.headerActions}>
          <span className={styles.collectionCount}>
            {loading ? "Loading" : `${modules.length} module${modules.length === 1 ? "" : "s"}`}
          </span>
          <button
            type="button"
            className={styles.cartToggle}
            onClick={() => setCartOpen((open) => !open)}
            aria-expanded={cartOpen}
            aria-controls="module-cart"
          >
            Cart <span>{cart.size}</span>
          </button>
        </div>
      </header>

      {cartOpen && (
        <aside className={styles.cartPanel} id="module-cart" aria-label="Shopping cart">
          <div className={styles.cartHeading}>
            <div>
              <h2>Your cart</h2>
              <p>Demo checkout · no payment collected</p>
            </div>
            <button type="button" onClick={() => setCartOpen(false)} aria-label="Close cart">
              ×
            </button>
          </div>
          {cartModules.length === 0 ? (
            <p className={styles.cartEmpty}>Your cart is empty. Add a module to get started.</p>
          ) : (
            <>
              <ul className={styles.cartItems}>
                {cartModules.map((module) => (
                  <li key={module.id}>
                    <span>{module.title}</span>
                    <strong>₹10</strong>
                    <button
                      type="button"
                      onClick={() => toggleCart(module.id)}
                      aria-label={`Remove ${module.title} from cart`}
                    >
                      Remove
                    </button>
                  </li>
                ))}
              </ul>
              <div className={styles.cartTotal}>
                <span>Total</span>
                <strong>₹{cartTotal}</strong>
              </div>
              <button
                type="button"
                className={styles.checkoutButton}
                onClick={checkout}
                disabled={checkingOut}
              >
                {checkingOut ? "Completing demo checkout..." : "Complete demo purchase"}
              </button>
            </>
          )}
        </aside>
      )}

      <main className={styles.catalog}>
        <div className={styles.heading}>
          <p className={styles.eyebrow}>Practice collection</p>
          <h1>Explore exam modules</h1>
          <p>Choose a subject and start building your score.</p>
        </div>

        {loading && <div className={styles.loading}>Loading modules...</div>}
        {!loading && modules.length === 0 && (
          <div className={styles.empty}>No modules are available yet.</div>
        )}

        <div className={styles.grid}>
          {modules.map((module, index) => {
            const isSubscribed = subscribed.has(module.id);
            const isInCart = cart.has(module.id);
            return (
              <article key={module.id} className={styles.tile}>
                <div className={styles.cover}>
                    <span className={styles.coverLabel}>Exam module</span>
                    <span className={styles.initial}>{module.title?.trim()?.charAt(0)?.toUpperCase() || "E"}</span>
                    {isSubscribed && <span className={styles.owned}>Added</span>}
                </div>
                <div className={styles.tileBody}>
                    <div className={styles.tileTopline}>
                      <span>Module {String(index + 1).padStart(2, "0")}</span>
                      {isSubscribed && <span className={styles.ready}>Ready</span>}
                      {!isSubscribed && isInCart && <span className={styles.inCart}>In cart</span>}
                    </div>
                    <h2>{module.title}</h2>
                    <p className={styles.description}>
                      {module.description || "Practice questions and track your progress in this module."}
                    </p>
                    <div className={styles.price}>₹10 <span>one-time · demo checkout</span></div>
                    <button
                      type="button"
                      onClick={() => (isSubscribed ? startTest(module) : toggleCart(module.id))}
                      disabled={busyId === module.id || checkingOut}
                      className={isSubscribed ? styles.primaryButton : isInCart ? styles.removeCartButton : styles.subscribeButton}
                    >
                      {busyId === module.id
                        ? "Loading..."
                        : isSubscribed
                        ? "Start practice"
                        : isInCart
                        ? "Remove from cart"
                        : "Add to cart"}
                    </button>
                </div>
              </article>
            );
          })}
        </div>
      </main>
      <ToastContainer />
    </div>
  );
};

export default Modules;
