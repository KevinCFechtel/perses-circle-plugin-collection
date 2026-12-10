package model

import (
	"list"

	"github.com/kevincfechtel/perses-circle-plugin-collection/schemas/common"
)

#Column: {
	common.#Presentation
	id:       common.#ID
	title:    common.#Nonempty
	source:   "name" | "label" | "value" | "json"
	key?:     common.#Nonempty
	query?:   common.#Query
	filter?:  bool
	summary?: "health" | "update"
	if source == "label" || source == "json" {
		key!: common.#Nonempty
	}
}

kind: "CircleTable"
spec: close({
	common.#Base
	joinKeys?: [...common.#Nonempty] & list.UniqueItems
	columns?:  [...#Column]
	sort?: {
		column:    common.#ID
		direction: "asc" | "desc"
	}
	search?:           bool
	summary?:          bool
	link?:             common.#Link
	maxSkewSeconds?:   number & >=0
	jsonRowsKey?:      common.#Nonempty
	jsonTimestampKey?: common.#Nonempty
	if columns != _|_ {
		_ids: [for column in columns {column.id}] & list.UniqueItems
		if len(columns) > 0 {
			if sort != _|_ {
				_sortSupported: true & list.Contains(_ids, sort.column)
			}
		}
	}
	if columns == _|_ {
		if sort != _|_ {
			sort: column: "name" | "value"
		}
	}
})
