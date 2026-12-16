.PHONY: packs

packs:
	@find dist/images/packs -type f -name '*.webp' -print0 | while IFS= read -r -d '' file; do \
		[ "$$(magick identify -format '%wx%h' "$$file")" = 160x256 ] && continue; \
		tmp="$$file.tmp"; \
		magick "$$file" -gravity center -crop 160x256+0+0 +repage "$$tmp" && mv "$$tmp" "$$file"; \
	done
