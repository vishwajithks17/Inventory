import styles from "./Content.module.scss";

export function Banner() {
  return (
    <div className={styles.banner}>
      <h1>Welcome to Our Store</h1>
      <p>Discover amazing products at great prices</p>
    </div>
  );
}
