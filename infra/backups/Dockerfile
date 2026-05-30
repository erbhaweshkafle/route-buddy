FROM alpine:3.19

RUN apk add --no-cache \
    postgresql-client \
    mongodb-tools \
    bash

COPY backup.sh /scripts/backup.sh
COPY crontab /etc/crontabs/root

RUN chmod +x /scripts/backup.sh

CMD ["crond", "-f", "-l", "2"]
