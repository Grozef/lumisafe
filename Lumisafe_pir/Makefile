CC = gcc
CFLAGS = -Wall -Wextra -O2 -Iinclude
LDFLAGS = -lgpiod -lmosquitto

SRC = src/main.c src/gpio_sensor.c src/led_actuator.c src/mqtt_client.c
OBJ = $(SRC:.c=.o)
TARGET = lumisafe_pir

all: $(TARGET)

$(TARGET): $(OBJ)
	$(CC) $(OBJ) -o $(TARGET) $(LDFLAGS)

%.o: %.c
	$(CC) $(CFLAGS) -c $< -o $@

clean:
	rm -f $(OBJ) $(TARGET)

.PHONY: all clean
