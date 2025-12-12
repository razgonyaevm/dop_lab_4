(ns dop-lab-4.handler
  (:require [ring.util.response :as resp]
            [ring.util.request :as req]
            [hiccup.page :refer [html5 include-js include-css]]
            [hiccup.form :refer [form-to label text-field check-box submit-button]]
            [hiccup.element :refer [link-to]]
            [dop-lab-4.util :as util]
            [dop-lab-4.model :as model]
            [clojure.java.io :as io]
            [clojure.string :as str]))

(defn javascript-tag [script]
  [:script {:type "text/javascript"} script])

;; ====================
;; Конфигурация
;; ====================

(def config
  {:title "Лабораторная работа 4 - Area Checker"
   :student "Разгоняев Максим Витальевич"
   :group "P3231"
   :variant "2211"
   :min-x -3 :max-x 5
   :min-y -3 :max-y 5
   :available-r [1.0 1.5 2.0 2.5 3.0]
   :available-x (vec (sort util/available-x))})

;; ====================
;; HTML Шаблоны
;; ====================

(defn base-layout [title & content]
  (html5
    [:head
     [:meta {:charset "UTF-8"}]
     [:title title]
     (include-css "/css/style.css")
     (include-css "/css/form.css")
     [:meta {:name "app-config"
             :data-context-path ""
             :data-min-x (:min-x config)
             :data-max-x (:max-x config)
             :data-min-y (:min-y config)
             :data-max-y (:max-y config)}]]
    [:body content]))

(defn header []
  [:div {:class "header"}
   [:h2 "ФИО: " (:student config)]
   [:h3 "Группа: " (:group config)]
   [:h3 "Вариант: " (:variant config)]])

(defn error-message [error]
  (when error
    [:div {:class "error-message" :id "serverError"}
     [:strong "Ошибка: "] error
     [:button {:onclick "hideServerError()" :style "margin-left: 10px;"} "×"]]))

(defn coordinate-form []
  [:div {:class "form-section"}
   [:form {:id "pointForm" :action "/control" :method "post"}
    [:h3 "Координата X:"]
    [:input {:type "checkbox" :name "x" :value "-3"}] " -3"
    [:input {:type "checkbox" :name "x" :value "-2"}] " -2"
    [:input {:type "checkbox" :name "x" :value "-1"}] " -1"
    [:input {:type "checkbox" :name "x" :value "0"}] " 0"
    [:input {:type "checkbox" :name "x" :value "1"}] " 1"
    [:input {:type "checkbox" :name "x" :value "2"}] " 2"
    [:input {:type "checkbox" :name "x" :value "3"}] " 3"
    [:input {:type "checkbox" :name "x" :value "4"}] " 4"
    [:input {:type "checkbox" :name "x" :value "5"}] " 5"

    [:h3 "Координата Y:"]
    [:input {:type "text" :name "y" :id "y" :placeholder "от -3 до 5" :required "required"}]
    [:div {:id "yError" :class "error"}]

    [:h3 "Радиус R:"]
    [:input {:type "checkbox" :name "r" :value "1.0"}] " 1.0"
    [:input {:type "checkbox" :name "r" :value "1.5"}] " 1.5"
    [:input {:type "checkbox" :name "r" :value "2.0"}] " 2.0"
    [:input {:type "checkbox" :name "r" :value "2.5"}] " 2.5"
    [:input {:type "checkbox" :name "r" :value "3.0"}] " 3.0"

    [:br]
    [:input {:type "submit" :value "Проверить"}]
    [:button {:type "button" :onclick "document.querySelector('form').reset()"} "Очистить данные"]]])

(defn plot-section []
  [:div {:class "form-section"}
   [:h3 "Область на координатной плоскости"]
   [:canvas {:id "plotCanvas" :width "400" :height "400" :style "border:1px solid #000; cursor: crosshair"}]
   [:div {:id "plotInfo"} "Выберите R для отображения области"]])

(defn results-table [results]
  (if (seq results)
    [:div
     [:div {:class "results-info"}
      [:p "Всего выполнено проверок: " [:strong (count results)]]]
     [:table {:id "resultsTable"}
      [:thead
       [:tr
        [:th "X"] [:th "Y"] [:th "R"]
        [:th "Результат"] [:th "Время проверки"] [:th "Время обработки"]]]
      [:tbody
       (for [result (reverse results)]
         [:tr
          [:td (:x result)]
          [:td (:y result)]
          [:td (:r result)]
          [:td {:class (if (:hit result) "hit" "miss")}
           (if (:hit result) "Попадание" "Промах")]
          [:td (:timestamp result)]
          [:td (str (:processing-time result) " мс")]])]]]
    [:div {:class "no-results"}
     [:p "Пока не выполнено ни одной проверки"]
     [:p "Заполните форму и нажмите 'Проверить' чтобы увидеть результат"]]))

;; ====================
;; Главная страница
;; ====================

(defn main-page [request]
  (let [session (:session request)
        point-bean (or (:point-bean session) (model/create-bean))
        results (model/get-results point-bean)]

    (-> (resp/response
          (base-layout (:title config)
                       (header)

                       ;; Сообщение об очистке
                       (when (= "true" (get-in request [:params "cleared"]))
                         [:script "showToast('Все результаты успешно очищены', 'success', 3000);"])

                       ;; Ошибки валидации
                       (error-message (get-in request [:params "error"]))

                       [:div {:class "form-container"}
                        (coordinate-form)
                        (plot-section)]

                       [:div {:class "results-section"}
                        [:h3 "Результаты предыдущих проверок"]
                        (results-table results)]

                       ;; JavaScript файлы
                       (include-js "/js/notifications.js")
                       (include-js "/js/util.js")
                       (include-js "/js/validation.js")
                       (include-js "/js/plot.js")
                       (include-js "/js/main.js")

                       ;; Инициализация данных
                       (javascript-tag
                         (str "window.pointResults = "
                              (if (seq results)
                                (str "[" (clojure.string/join ","
                                      (map #(str "{x:" (:x %) ",y:" (:y %) ",r:" (:r %) ",hit:" (:hit %) ",timestamp:\"" (:timestamp %) "\",\"processingTime\":" (:processing-time %) "}")
                                           results)) "]")
                                "[]") ";"))))

        (resp/content-type "text/html; charset=UTF-8")
        (assoc :session (assoc session :point-bean point-bean)))))

;; ====================
;; Страница результатов
;; ====================

(defn result-page [request]
  (let [session (:session request)
        params (:params request)
        point-bean (:point-bean session)
        parsed-params (util/parse-params params)
        validation (util/validate-point-params parsed-params)]

    (if-let [errors (first validation)]
      ;; Есть ошибки валидации
      (resp/redirect (str "/control?error=" (java.net.URLEncoder/encode (str errors))))

      ;; Валидация прошла успешно
      (let [{:keys [x y r]} parsed-params
            hits (util/check-hits parsed-params)]

        ;; Сохраняем результаты
        (doseq [hit hits]
          (model/add-result! point-bean (model/create-result (:x hit) (:y hit) (:r hit) (:hit hit)))
          (Thread/sleep 10))

        (-> (resp/response
              (base-layout "Результат проверки"
                           [:div {:class "header"}
                            [:h2 "Результат проверки попадания точки"]
                            (link-to "/control" "← Вернуться к форме")]

                           [:div {:class "result-summary"}
                            [:h3 "Текущая проверка"]
                            [:p [:strong "Координаты X:"] (str/join ", " x)]
                            [:p [:strong "Координата Y:"] y]
                            [:p [:strong "Выбранные радиусы R:"] (str/join ", " r)]
                            [:p [:strong "Количество проверок:"] (count hits)]]

                           (when (seq hits)
                             [:div {:class "current-check"}
                              [:h3 "Результаты проверки для каждой точки:"]
                              (for [hit hits]
                                [:div {:class (str "radius-result" (if (:hit hit) "" " miss"))}
                                 [:strong (str "R = " (:r hit) ", X = " (:x hit) ", Y = " (:y hit) ":")]
                                 (if (:hit hit)
                                   " Точка попадает в область"
                                   " Точка не попадает в область")])])

                           [:div {:class "results-section"}
                            [:h3 "Полная история всех проверок"]
                            (let [all-results (model/get-results point-bean)]
                              (if (seq all-results)
                                [:div
                                 [:div {:class "results-info"}
                                  [:p "Всего выполнено проверок: " [:strong (count all-results)]]
                                  [:p "Показаны все результаты в обратном хронологическом порядке (новые сверху)"]]
                                 [:table {:id "resultsTable"}
                                  [:thead
                                   [:tr
                                    [:th "X"] [:th "Y"] [:th "R"]
                                    [:th "Результат"] [:th "Время проверки"] [:th "Время обработки"]]]
                                  [:tbody
                                   (for [result (reverse all-results)]
                                     [:tr
                                      [:td (:x result)]
                                      [:td (:y result)]
                                      [:td (:r result)]
                                      [:td {:class (if (:hit result) "hit" "miss")}
                                       (if (:hit result) "Попадание" "Промах")]
                                      [:td (:timestamp result)]
                                      [:td (str (:processing-time result) " мс")]])]]]
                                [:div {:class "no-results"} [:p "История результатов пуста"]]))]

                           [:div {:style "margin-top: 30px; text-align: center;"}
                            (link-to {:class "btn-primary"} "/control" "Выполнить новую проверку")
                            [:button {:class "btn-secondary" :onclick "window.history.back()"} "Назад"]]

                           (include-js "/js/notifications.js")
                           (javascript-tag
                             (str "document.addEventListener('DOMContentLoaded', function() {
                      showNotification('Выполнено " (count hits) " проверок', 'info', 5000);
                    });"))))

            (resp/content-type "text/html; charset=UTF-8")
            (assoc :session (assoc session :point-bean point-bean)))))))

;; ====================
;; Контроллер (ControllerServlet)
;; ====================

(defn control-handler [request]
  (let [params (:params request)
        parsed-params (util/parse-params params)]

    (cond
      (util/is-clear-action? parsed-params)
      (do
        (let [session (:session request)
              point-bean (:point-bean session)]
          (when point-bean
            (model/clear-results! point-bean))
          (-> (resp/redirect "/control?cleared=true")
              (assoc :session (dissoc session :point-bean)))))

      (util/has-point-data? parsed-params)
      (do
        (result-page request))

      :else
      (do
        (main-page request)))))

;; ====================
;; Обработка resources
;; ====================

(defn static-handler [request]
  (let [uri (:uri request)
        resource-path (str "public" uri)]
    (if-let [resource (io/resource resource-path)]
      (let [content-type (condp #(.endsWith %2 %1) uri
                           ".css" "text/css"
                           ".js" "application/javascript"
                           ".html" "text/html"
                           "image/png" "text/plain")]
        {:status 200
         :headers {"Content-Type" content-type}
         :body (io/input-stream resource)})
      {:status 404 :body "Not Found"})))

;; ====================
;; Маршрутизатор
;; ====================

(defn app-routes [request]
  (let [uri (:uri request)]
    (cond
      (= uri "/control") (control-handler request)
      (= uri "/") (resp/redirect "/control")
      (= uri "/check") (result-page request)
      :else (static-handler request))))