<?php

class SortOrderTest extends WP_UnitTestCase {
	public function test_meta_boxes_sorted_by_order() {
		$meta_boxes = [
			[ 'id' => 'c', 'order' => 3 ],
			[ 'id' => 'a', 'order' => 1 ],
			[ 'id' => 'b', 'order' => 2 ],
			[ 'id' => 'd' ], // missing order → 0
			[ 'id' => 'e', 'order' => 1 ],
		];

		array_multisort( array_map( fn( $mb ) => (int) ( $mb['order'] ?? 0 ), $meta_boxes ), array_keys( $meta_boxes ), $meta_boxes );

		$ids = wp_list_pluck( $meta_boxes, 'id' );

		$this->assertSame( [ 'd', 'a', 'e', 'b', 'c' ], $ids );
	}
}
