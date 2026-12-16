.PHONY: build test demo grafico serve assets check clean

build:
	./bin/ara733 --version

test:
	node --test tests/*.test.ts

demo:
	./bin/ara733 demo

grafico:
	./bin/ara733 grafico > assets/grafico.svg

serve:
	./bin/ara733 serve

assets:
	python3 tools/make_assets.py

check: test
	./bin/ara733 grafico > /tmp/ara733-grafico-check.svg
	diff assets/grafico.svg /tmp/ara733-grafico-check.svg
	./bin/ara733 demo > /dev/null

clean:
	rm -rf node_modules dist
