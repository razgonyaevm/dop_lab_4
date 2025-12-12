(ns dop-lab-4.util)

;; ====================
;; Валидация параметров
;; ====================

(def available-x #{-3 -2 -1 0 1 2 3 4 5})
(def available-r #{1.0 1.5 2.0 2.5 3.0})
(def min-y -3)
(def max-y 5)

(defn parse-double-safe [s]
  (try
    (Double/parseDouble s)
    (catch Exception _ nil)))

(defn parse-params [params]
  (let [x-params (if-let [x (:x params)]
                   (if (vector? x) x [x])
                   [])
        r-params (if-let [r (:r params)]
                   (if (vector? r) r [r])
                   [])]
    (let [result {:x (keep parse-double-safe x-params)
                  :y (parse-double-safe (:y params))
                  :r (keep parse-double-safe r-params)
                  :action (:action params)}]
      result)))

(defn has-point-data? [params]
  (let [{:keys [x y r]} params
        result (and (seq x) (some? y) (seq r))]
    result))

(defn is-clear-action? [params]
  (= "clear" (:action params)))

(defn validate-point-params [params]
  (let [{:keys [x y r]} params
        errors []]
    (let [result (cond-> errors
                  (not (seq x))
                  (conj "Необходимо выбрать хотя бы одно значение X")

                  (not (every? #(available-x (int %)) x))
                  (conj "Некорректные значения X")

                  (> (count x) 5)
                  (conj "Можно выбрать до 5 значений X")

                  (nil? y)
                  (conj "Необходимо указать значение Y")

                  (not (and (>= y min-y) (<= y max-y)))
                  (conj (str "Y должен быть в диапазоне от " min-y " до " max-y))

                  (not (seq r))
                  (conj "Необходимо выбрать хотя бы одно значение R")

                  (not (every? available-r r))
                  (conj "Некорректные значения R")

                  (> (count r) 5)
                  (conj "Можно выбрать до 5 значений R"))]
      result)))

;; ====================
;; Проверка попадания (AreaChecker)
;; ====================

(defn check-hit [x y r]
  (cond
    ;; Треугольник в первой четверти
    (and (>= x 0) (>= y 0) (<= y (+ (- x) r)))
    true

    ;; Четверть круга в третьей четверти
    (and (<= x 0) (<= y 0) (<= (+ (* x x) (* y y)) (* (/ r 2) (/ r 2))))
    true

    ;; Квадрат в четвертой четверти
    (and (>= x 0) (<= y 0) (<= x r) (>= y (- r)))
    true

    :else false))

(defn check-hits [params]
  (let [{:keys [x y r]} params
        start-time (System/nanoTime)]
    (for [x-val x
          r-val r]
      (let [hit? (check-hit x-val y r-val)
            processing-time (/ (- (System/nanoTime) start-time) 1000000.0)]
        {:x x-val :y y :r r-val :hit hit? :processing-time processing-time}))))