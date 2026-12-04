function showCatServing() {
  const stage = document.querySelector(".shop-stage");
  if (!stage) return;
  stage.classList.remove("is-serving");
  void stage.offsetWidth;
  stage.classList.add("is-serving");
  window.setTimeout(() => stage.classList.remove("is-serving"), 1300);
}

