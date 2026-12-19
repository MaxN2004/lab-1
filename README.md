cd lab-1
venv\Scripts\activate
python manage.py runserver - запуск сервера
docker compose up -d - поднимаем базу

Получить одного сотрудника по id, обновить и удалить:
curl http://127.0.0.1:8000/api/employees/1/
curl -X PATCH http://127.0.0.1:8000/api/employees/1/ -H "Content-Type: application/json" -d '{"position": "Ведущий менеджер"}'
curl -X DELETE http://127.0.0.1:8000/api/employees/2/

http://127.0.0.1:8000/api/employees/
## Запуск в Docker

cp .env.example .env        # и заполнить SECRET_KEY, пароли
docker compose up -d --build
docker compose exec web python manage.py migrate
docker compose exec web python manage.py createsuperuser

Сайт: http://localhost:8000/, admin panel: http://localhost:8000/admin/

Для разработки (IDE, pre-commit) на хосте:

python -m venv venv && source venv/bin/activate
pip install -r requirements/dev.txt
pre-commit install
## Тесты и покрытие

Запуск тестов (быстрый хешер паролей MD5 из `config/settings/test.py`):

    docker compose exec web python manage.py test --settings=config.settings.test

Покрытие:

    docker compose exec web coverage run manage.py test --settings=config.settings.test
    docker compose exec web coverage report
    docker compose exec web coverage html   # отчёт в htmlcov/index.html

Текущее покрытие — **≈ 86 %**. Лучше всего покрыт сервисный слой
`orders/services.py` (~96 %); `seed_catalog` — 0 %, часть веток ошибок
в `cart/views.py`, `cart/api.py` и `except OSError` в
`orders/notifications.py` не покрыта.

## Счётчик промокода при отмене заказа
Отмена заказа не возвращает счетчик промокода, возвращаются только остатки товаров. Ответ на вопрос является ли это правильным с точки зрения бизнеса я считаю неоднозначным: с одной стороны это защита от злоупотреблений, с другой стороны, если промокод будет возвращаться при отмене, то так будет честнее по отношению к покупателю, если он передумал оформлять заказ. В обеих случаях нужно взвешивать как плюсы, так и минусы от решения.
Ветки: `main` — релизы, `develop` — разработка, задачи — `feature/*` от `develop`.
git add README.md
git commit -m "docs: describe docker setup and branching"
git push -u origin feature/docker-dev
