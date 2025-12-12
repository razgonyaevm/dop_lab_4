(ns dop-lab-4.model
  (:import [java.text SimpleDateFormat]
           [java.util Date]))

;; ====================
;; Модель результата (PointResult)
;; ====================

(defrecord PointResult [x y r hit timestamp processing-time])

(defn create-result [x y r hit]
  (let [formatter (SimpleDateFormat. "yyyy-MM-dd HH:mm:ss")
        timestamp (.format formatter (Date.))
        processing-time 0.0] ; Можно заменить реальным временем
    (->PointResult x y r hit timestamp processing-time)))

(defn result->json [result]
  (pr-str
    {:x (:x result)
     :y (:y result)
     :r (:r result)
     :hit (:hit result)
     :timestamp (:timestamp result)
     :processing-time (:processing-time result)}))

;; ====================
;; Хранилище результатов (PointBean)
;; ====================

(defn create-bean []
  (atom {:results [] :max-results 50}))

(defn add-result! [bean result]
  (swap! bean
         (fn [state]
           (let [results (:results state)
                 max-results (:max-results state)
                 new-results (conj results result)]
             (if (> (count new-results) max-results)
               {:results (vec (rest new-results)) :max-results max-results}
               {:results new-results :max-results max-results})))))

(defn get-results [bean]
  (:results @bean))

(defn clear-results! [bean]
  (swap! bean assoc :results []))

(defn results-count [bean]
  (count (get-results bean)))

(defn results->json [bean]
  (pr-str (get-results bean)))